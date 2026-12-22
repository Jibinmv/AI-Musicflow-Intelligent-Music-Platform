import json
import os
from typing import Dict, List, Optional, Set, Tuple

import joblib
import numpy as np
import pandas as pd


class MusicRecommenderService:
    """
    Loads the pre-trained KNN, K-Means, scaler, feature list, scaled matrix,
    and dataset without altering row alignment, and pairs them with the local
    music manifest for audio availability.
    """

    def __init__(self, data_dir: str, music_dir: str):
        self.data_dir = os.path.abspath(data_dir)
        self.music_dir = os.path.abspath(music_dir)
        self.manifest_path = os.path.join(self.music_dir, "manifest.json")

        csv_path = os.path.join(self.data_dir, "songs_data.csv")
        knn_path = os.path.join(self.data_dir, "knn.pkl")
        x_scaled_path = os.path.join(self.data_dir, "X_scaled.pkl")
        scaler_path = os.path.join(self.data_dir, "scaler.pkl")
        kmeans_path = os.path.join(self.data_dir, "kmeans.pkl")
        features_path = os.path.join(self.data_dir, "features.pkl")

        # Load dataset preserving original row order (never sort/deduplicate in place)
        self.df = pd.read_csv(csv_path)
        self.knn = joblib.load(knn_path)
        self.X_scaled = joblib.load(x_scaled_path)
        self.scaler = joblib.load(scaler_path)
        self.kmeans = joblib.load(kmeans_path)
        self.features: List[str] = list(joblib.load(features_path))

        # Validate strict alignment across CSV, feature matrix, and trained models
        if len(self.df) != self.X_scaled.shape[0]:
            raise ValueError(
                f"Alignment error: songs_data.csv has {len(self.df)} rows, "
                f"X_scaled.pkl has {self.X_scaled.shape[0]} rows."
            )
        if self.X_scaled.shape[1] != len(self.features):
            raise ValueError(
                f"Feature mismatch: X_scaled has {self.X_scaled.shape[1]} cols, "
                f"features.pkl has {len(self.features)} names."
            )
        if hasattr(self.knn, "_fit_X") and self.knn._fit_X.shape != self.X_scaled.shape:
            raise ValueError(
                f"KNN fit matrix shape {self.knn._fit_X.shape} does not match "
                f"X_scaled shape {self.X_scaled.shape}."
            )
        required_cols = {"track_id", "track_name", "track_artist", "cluster", *self.features}
        missing = required_cols - set(self.df.columns)
        if missing:
            raise ValueError(f"songs_data.csv is missing required columns: {sorted(missing)}")

        # Map track_id -> exact positional row index in df / X_scaled
        self.track_id_to_idx: Dict[str, int] = {
            str(tid): idx for idx, tid in enumerate(self.df["track_id"].astype(str))
        }

        # Precompute lowercase search columns in a separate Series (preserving df index)
        self._name_lower = self.df["track_name"].astype(str).str.lower()
        self._artist_lower = self.df["track_artist"].astype(str).str.lower()
        self._album_lower = self.df["track_album_name"].astype(str).str.lower()
        self._genre_lower = self.df["playlist_genre"].astype(str).str.lower()

        # Precompute static popularity-sorted positional indices
        self._popularity_order = np.argsort(-self.df["track_popularity"].to_numpy(dtype=np.int64), kind="mergesort")

        # Load audio manifest
        self._manifest_tracks: Dict[str, Dict] = {}
        self.reload_manifest()

        # Precompute cluster summaries from real dataset rows
        self.cluster_summaries: Dict[int, Dict] = self._compute_cluster_summaries()

    def reload_manifest(self) -> None:
        if not os.path.isfile(self.manifest_path):
            self._manifest_tracks = {}
            return
        with open(self.manifest_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        raw_tracks = data.get("tracks", {}) if isinstance(data, dict) else {}
        cleaned: Dict[str, Dict] = {}
        for tid, entry in raw_tracks.items():
            if not isinstance(entry, dict) or "file" not in entry:
                continue
            cleaned[str(tid)] = entry
        self._manifest_tracks = cleaned

    def resolve_audio_path(self, track_id: str) -> Optional[str]:
        entry = self._manifest_tracks.get(str(track_id))
        if not entry:
            return None
        rel_path = str(entry.get("file", "")).replace("\\", "/").lstrip("/")
        if not rel_path:
            return None
        abs_path = os.path.abspath(os.path.join(self.music_dir, rel_path))
        # Guard against directory traversal outside music_dir
        if os.path.commonpath([self.music_dir, abs_path]) != self.music_dir:
            return None
        if not os.path.isfile(abs_path):
            return None
        return abs_path

    def has_playable_audio(self, track_id: str) -> bool:
        return self.resolve_audio_path(track_id) is not None

    def get_playable_track_ids(self) -> Set[str]:
        return {tid for tid in self._manifest_tracks if self.resolve_audio_path(tid) is not None}

    def _compute_cluster_summaries(self) -> Dict[int, Dict]:
        playable_ids = self.get_playable_track_ids()
        summaries: Dict[int, Dict] = {}
        for cl_val, group in self.df.groupby("cluster"):
            cl_id = int(cl_val)
            top_genres = [str(g) for g in group["playlist_genre"].value_counts().head(3).index.tolist()]
            playable_in_cl = int(group["track_id"].astype(str).isin(playable_ids).sum())
            summaries[cl_id] = {
                "cluster_id": cl_id,
                "track_count": int(len(group)),
                "playable_count": playable_in_cl,
                "top_genres": top_genres,
                "mean_danceability": round(float(group["danceability"].mean()), 4),
                "mean_energy": round(float(group["energy"].mean()), 4),
                "mean_valence": round(float(group["valence"].mean()), 4),
                "mean_acousticness": round(float(group["acousticness"].mean()), 4),
                "mean_tempo": round(float(group["tempo"].mean()), 2),
            }
        return summaries

    def _row_to_summary(self, row_idx: int) -> Dict:
        row = self.df.iloc[row_idx]
        tid = str(row["track_id"])
        audio_path = self.resolve_audio_path(tid)
        has_audio = audio_path is not None
        manifest_entry = self._manifest_tracks.get(tid, {})
        return {
            "track_id": tid,
            "track_name": str(row["track_name"]),
            "track_artist": str(row["track_artist"]),
            "track_popularity": int(row["track_popularity"]),
            "track_album_name": str(row["track_album_name"]),
            "track_album_release_date": str(row["track_album_release_date"]),
            "playlist_genre": str(row["playlist_genre"]),
            "playlist_subgenre": str(row["playlist_subgenre"]),
            "duration_ms": int(row["duration_ms"]),
            "cluster": int(row["cluster"]),
            "has_audio": has_audio,
            "audio_url": f"/api/audio/{tid}" if has_audio else None,
            "audio_license": manifest_entry.get("license") if has_audio else None,
        }

    def _row_to_detail(self, row_idx: int) -> Dict:
        base = self._row_to_summary(row_idx)
        row = self.df.iloc[row_idx]
        cl_id = int(row["cluster"])
        playable_ids = self.get_playable_track_ids()
        # Refresh playable count for the cluster dynamically
        cl_summary = dict(self.cluster_summaries[cl_id])
        cl_mask = self.df["cluster"] == cl_id
        cl_summary["playable_count"] = int(self.df.loc[cl_mask, "track_id"].astype(str).isin(playable_ids).sum())

        base.update(
            {
                "track_album_id": str(row["track_album_id"]),
                "playlist_name": str(row["playlist_name"]),
                "playlist_id": str(row["playlist_id"]),
                "features": {
                    "danceability": float(row["danceability"]),
                    "energy": float(row["energy"]),
                    "key": int(row["key"]),
                    "loudness": float(row["loudness"]),
                    "mode": int(row["mode"]),
                    "speechiness": float(row["speechiness"]),
                    "acousticness": float(row["acousticness"]),
                    "instrumentalness": float(row["instrumentalness"]),
                    "liveness": float(row["liveness"]),
                    "valence": float(row["valence"]),
                    "tempo": float(row["tempo"]),
                    "duration_ms": int(row["duration_ms"]),
                },
                "cluster_summary": cl_summary,
            }
        )
        return base

    def get_song(self, track_id: str) -> Optional[Dict]:
        idx = self.track_id_to_idx.get(str(track_id))
        if idx is None:
            return None
        return self._row_to_detail(idx)

    def get_song_summary(self, track_id: str) -> Optional[Dict]:
        idx = self.track_id_to_idx.get(str(track_id))
        if idx is None:
            return None
        return self._row_to_summary(idx)

    def list_songs(
        self,
        offset: int = 0,
        limit: int = 24,
        genre: Optional[str] = None,
        cluster: Optional[int] = None,
        playable_only: bool = False,
        sort_by: str = "popularity",
    ) -> Tuple[int, List[Dict]]:
        mask = np.ones(len(self.df), dtype=bool)
        if genre:
            mask &= (self._genre_lower == genre.strip().lower()).to_numpy()
        if cluster is not None:
            mask &= (self.df["cluster"].to_numpy() == cluster)
        if playable_only:
            playable_ids = self.get_playable_track_ids()
            mask &= self.df["track_id"].astype(str).isin(playable_ids).to_numpy()

        if sort_by == "popularity":
            ordered_indices = self._popularity_order[mask[self._popularity_order]]
        elif sort_by == "title":
            matching = np.flatnonzero(mask)
            ordered_indices = matching[np.argsort(self._name_lower.iloc[matching].to_numpy(), kind="mergesort")]
        elif sort_by == "artist":
            matching = np.flatnonzero(mask)
            ordered_indices = matching[np.argsort(self._artist_lower.iloc[matching].to_numpy(), kind="mergesort")]
        else:
            ordered_indices = np.flatnonzero(mask)

        total = int(len(ordered_indices))
        page_indices = ordered_indices[offset : offset + limit]
        items = [self._row_to_summary(int(idx)) for idx in page_indices]
        return total, items

    def search_songs(
        self,
        q: str = "",
        genre: Optional[str] = None,
        playable_only: bool = False,
        offset: int = 0,
        limit: int = 30,
    ) -> Tuple[int, List[Dict]]:
        query = q.strip().lower()
        mask = np.ones(len(self.df), dtype=bool)

        if query:
            name_hit = self._name_lower.str.contains(query, regex=False).to_numpy()
            artist_hit = self._artist_lower.str.contains(query, regex=False).to_numpy()
            album_hit = self._album_lower.str.contains(query, regex=False).to_numpy()
            mask &= (name_hit | artist_hit | album_hit)

        if genre:
            mask &= (self._genre_lower == genre.strip().lower()).to_numpy()

        if playable_only:
            playable_ids = self.get_playable_track_ids()
            mask &= self.df["track_id"].astype(str).isin(playable_ids).to_numpy()

        # Sort matches by popularity while never modifying self.df
        ordered_indices = self._popularity_order[mask[self._popularity_order]]
        total = int(len(ordered_indices))
        page_indices = ordered_indices[offset : offset + limit]
        items = [self._row_to_summary(int(idx)) for idx in page_indices]
        return total, items

    def get_recommendations(
        self,
        track_id: str,
        limit: int = 10,
        playable_only: bool = False,
        exclude_track_ids: Optional[Set[str]] = None,
    ) -> Optional[Dict]:
        idx = self.track_id_to_idx.get(str(track_id))
        if idx is None:
            return None

        source_song = self._row_to_detail(idx)
        excluded: Set[str] = {str(track_id)}
        if exclude_track_ids:
            excluded.update(str(t) for t in exclude_track_ids)

        playable_ids = self.get_playable_track_ids() if playable_only else None

        # Progressive neighbor expansion using the existing trained KNN model
        total_rows = len(self.df)
        if playable_only:
            search_steps = [min(250, total_rows), min(2000, total_rows), min(8000, total_rows), total_rows]
        else:
            search_steps = [min(limit + len(excluded) + 15, total_rows), total_rows]

        results: List[Dict] = []
        seen_ids: Set[str] = set(excluded)
        seen_signatures: Set[Tuple[str, str]] = {
            (
                str(self.df.iloc[idx]["track_name"]).strip().lower(),
                str(self.df.iloc[idx]["track_artist"]).strip().lower(),
            )
        }
        for ex_tid in excluded:
            ex_idx = self.track_id_to_idx.get(ex_tid)
            if ex_idx is not None:
                seen_signatures.add(
                    (
                        str(self.df.iloc[ex_idx]["track_name"]).strip().lower(),
                        str(self.df.iloc[ex_idx]["track_artist"]).strip().lower(),
                    )
                )

        query_vec = self.X_scaled[idx].reshape(1, -1)

        for k in dict.fromkeys(search_steps):
            distances, indices = self.knn.kneighbors(query_vec, n_neighbors=k)
            results = []
            step_seen_ids = set(seen_ids)
            step_seen_sigs = set(seen_signatures)

            for neighbor_idx, distance in zip(indices[0], distances[0]):
                n_idx = int(neighbor_idx)
                n_row = self.df.iloc[n_idx]
                n_tid = str(n_row["track_id"])
                sig = (
                    str(n_row["track_name"]).strip().lower(),
                    str(n_row["track_artist"]).strip().lower(),
                )
                if n_tid in step_seen_ids or sig in step_seen_sigs:
                    continue
                if playable_only and n_tid not in playable_ids:
                    continue
                step_seen_ids.add(n_tid)
                step_seen_sigs.add(sig)
                item = self._row_to_summary(n_idx)
                dist_val = float(distance)
                similarity = round(max(0.0, 1.0 - dist_val) * 100.0, 2)
                item["cosine_distance"] = round(dist_val, 6)
                item["similarity_score"] = similarity
                item["rank"] = len(results) + 1
                results.append(item)
                if len(results) >= limit:
                    break

            if len(results) >= limit or k == total_rows:
                break

        message = None
        if playable_only and len(results) == 0:
            message = (
                "No unseen playable recommendations remain in the local audio library. "
                "Add more licensed MP3/WAV files to music/manifest.json or clear your session exclusions."
            )
        elif playable_only and len(results) < limit:
            message = (
                f"Found {len(results)} playable KNN recommendation(s) matching your criteria "
                f"(out of {limit} requested)."
            )

        return {
            "source_song": source_song,
            "total_returned": len(results),
            "playable_only": playable_only,
            "message": message,
            "recommendations": results,
        }

    def get_genres(self) -> List[Dict]:
        playable_ids = self.get_playable_track_ids()
        genres_out: List[Dict] = []
        for genre_name, group in self.df.groupby("playlist_genre"):
            subgenres = [str(s) for s in group["playlist_subgenre"].value_counts().index.tolist()]
            playable_cnt = int(group["track_id"].astype(str).isin(playable_ids).sum())
            genres_out.append(
                {
                    "genre": str(genre_name),
                    "track_count": int(len(group)),
                    "playable_count": playable_cnt,
                    "subgenres": subgenres,
                    "avg_popularity": round(float(group["track_popularity"].mean()), 2),
                }
            )
        genres_out.sort(key=lambda g: g["track_count"], reverse=True)
        return genres_out

    def get_clusters(self) -> List[Dict]:
        playable_ids = self.get_playable_track_ids()
        out = []
        for cl_id in sorted(self.cluster_summaries.keys()):
            entry = dict(self.cluster_summaries[cl_id])
            cl_mask = self.df["cluster"] == cl_id
            entry["playable_count"] = int(self.df.loc[cl_mask, "track_id"].astype(str).isin(playable_ids).sum())
            out.append(entry)
        return out
