import mimetypes
import os
from typing import Optional, Set

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from database import Database
from recommender import MusicRecommenderService
from schemas import (
    ClusterSummary,
    GenreSummary,
    HealthResponse,
    HistoryEntry,
    HistoryEntryCreate,
    HistoryResponse,
    LibraryResponse,
    RecommendationResponse,
    SongDetail,
    SongListResponse,
)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
MUSIC_DIR = os.path.join(BASE_DIR, "music")
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "musicflow.db")

app = FastAPI(
    title="AI MusicFlow API",
    description="Intelligent music discovery and recommendation backend powered by pre-trained KNN and K-Means models.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

recommender = MusicRecommenderService(data_dir=DATA_DIR, music_dir=MUSIC_DIR)
db = Database(db_path=DB_PATH)


@app.get("/api/health", response_model=HealthResponse)
def health_check():
    db_status = db.check_health()
    return HealthResponse(
        status="ok",
        dataset_rows=len(recommender.df),
        feature_columns=recommender.features,
        x_scaled_shape=list(recommender.X_scaled.shape),
        n_clusters=int(recommender.kmeans.n_clusters),
        knn_metric=str(recommender.knn.metric),
        playable_tracks_available=len(recommender.get_playable_track_ids()),
        database_status=db_status,
    )


@app.get("/api/songs", response_model=SongListResponse)
def list_songs(
    offset: int = Query(0, ge=0),
    limit: int = Query(24, ge=1, le=100),
    genre: Optional[str] = Query(None),
    cluster: Optional[int] = Query(None, ge=0),
    playable_only: bool = Query(False),
    sort: str = Query("popularity", pattern="^(popularity|dataset_order|title|artist)$"),
):
    total, items = recommender.list_songs(
        offset=offset,
        limit=limit,
        genre=genre,
        cluster=cluster,
        playable_only=playable_only,
        sort_by=sort,
    )
    return SongListResponse(total=total, offset=offset, limit=limit, items=items)


@app.get("/api/songs/search", response_model=SongListResponse)
def search_songs(
    q: str = Query("", max_length=200),
    genre: Optional[str] = Query(None),
    playable_only: bool = Query(False),
    offset: int = Query(0, ge=0),
    limit: int = Query(30, ge=1, le=100),
):
    total, items = recommender.search_songs(
        q=q,
        genre=genre,
        playable_only=playable_only,
        offset=offset,
        limit=limit,
    )
    return SongListResponse(total=total, offset=offset, limit=limit, items=items)


@app.get("/api/songs/{track_id}", response_model=SongDetail)
def get_song(track_id: str):
    song = recommender.get_song(track_id)
    if song is None:
        raise HTTPException(status_code=404, detail=f"Track '{track_id}' not found in dataset.")
    return song


@app.get("/api/recommendations/{track_id}", response_model=RecommendationResponse)
def get_recommendations(
    track_id: str,
    limit: int = Query(10, ge=1, le=50),
    playable_only: bool = Query(False),
    exclude: Optional[str] = Query(None, description="Comma-separated track_ids to exclude"),
):
    exclude_ids: Set[str] = set()
    if exclude:
        exclude_ids = {t.strip() for t in exclude.split(",") if t.strip()}

    result = recommender.get_recommendations(
        track_id=track_id,
        limit=limit,
        playable_only=playable_only,
        exclude_track_ids=exclude_ids,
    )
    if result is None:
        raise HTTPException(status_code=404, detail=f"Track '{track_id}' not found in dataset.")
    return result


@app.get("/api/genres", response_model=list[GenreSummary])
def get_genres():
    return recommender.get_genres()


@app.get("/api/clusters", response_model=list[ClusterSummary])
def get_clusters():
    return recommender.get_clusters()


@app.get("/api/audio/{track_id}")
def stream_audio(track_id: str):
    song = recommender.get_song_summary(track_id)
    if song is None:
        raise HTTPException(status_code=404, detail=f"Track '{track_id}' not found.")
    audio_path = recommender.resolve_audio_path(track_id)
    if audio_path is None:
        raise HTTPException(
            status_code=404,
            detail=f"Preview unavailable: no local audio file found for track '{track_id}'.",
        )
    media_type, _ = mimetypes.guess_type(audio_path)
    return FileResponse(
        path=audio_path,
        media_type=media_type or "audio/wav",
        filename=os.path.basename(audio_path),
    )


@app.post("/api/history", response_model=HistoryEntry, status_code=201)
def record_history(payload: HistoryEntryCreate):
    song = recommender.get_song_summary(payload.track_id)
    if song is None:
        raise HTTPException(status_code=404, detail=f"Track '{payload.track_id}' not found.")

    entry = db.record_history(
        track_id=song["track_id"],
        track_name=payload.track_name or song["track_name"],
        track_artist=payload.track_artist or song["track_artist"],
        status=payload.status,
        playlist_genre=song["playlist_genre"],
        cluster=song["cluster"],
    )
    entry["has_audio"] = song["has_audio"]
    entry["audio_url"] = song["audio_url"]
    entry["duration_ms"] = song["duration_ms"]
    return entry


@app.get("/api/history", response_model=HistoryResponse)
def get_history(
    limit: int = Query(50, ge=1, le=200),
    status: Optional[str] = Query(None, pattern="^(started|completed|skipped)$"),
):
    rows = db.get_history(limit=limit, status=status)
    enriched = []
    for row in rows:
        song = recommender.get_song_summary(row["track_id"])
        row["has_audio"] = song["has_audio"] if song else False
        row["audio_url"] = song["audio_url"] if song else None
        row["duration_ms"] = song["duration_ms"] if song else None
        enriched.append(row)
    return HistoryResponse(total=len(enriched), items=enriched)


@app.delete("/api/history")
def clear_history():
    deleted = db.clear_history()
    return {"deleted": deleted}


@app.get("/api/library", response_model=LibraryResponse)
def get_library():
    track_ids = db.get_saved_track_ids()
    items = []
    for tid in track_ids:
        song = recommender.get_song_summary(tid)
        if song is not None:
            items.append(song)
    return LibraryResponse(total=len(items), items=items)


@app.post("/api/library/{track_id}")
def save_to_library(track_id: str):
    song = recommender.get_song_summary(track_id)
    if song is None:
        raise HTTPException(status_code=404, detail=f"Track '{track_id}' not found.")
    db.save_track(track_id)
    return {"saved": True, "track_id": track_id}


@app.delete("/api/library/{track_id}")
def remove_from_library(track_id: str):
    removed = db.remove_saved_track(track_id)
    return {"removed": removed, "track_id": track_id}
