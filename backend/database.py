import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Dict, List, Optional


class Database:
    """SQLite persistence for listening history and saved library tracks."""

    def __init__(self, db_path: str):
        self.db_path = db_path
        os.makedirs(os.path.dirname(db_path), exist_ok=True)
        self._init_schema()

    @contextmanager
    def _connect(self):
        conn = sqlite3.connect(self.db_path, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        try:
            yield conn
            conn.commit()
        finally:
            conn.close()

    def _init_schema(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS listening_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    track_id TEXT NOT NULL,
                    track_name TEXT NOT NULL,
                    track_artist TEXT NOT NULL,
                    playlist_genre TEXT,
                    cluster INTEGER,
                    status TEXT NOT NULL CHECK(status IN ('started', 'completed', 'skipped')),
                    played_at TEXT NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE INDEX IF NOT EXISTS idx_history_played_at
                ON listening_history (played_at DESC, id DESC)
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS saved_tracks (
                    track_id TEXT PRIMARY KEY,
                    saved_at TEXT NOT NULL
                )
                """
            )

    def check_health(self) -> str:
        with self._connect() as conn:
            conn.execute("SELECT 1").fetchone()
        return "ok"

    def record_history(
        self,
        track_id: str,
        track_name: str,
        track_artist: str,
        status: str,
        playlist_genre: Optional[str] = None,
        cluster: Optional[int] = None,
    ) -> Dict:
        played_at = datetime.now(timezone.utc).isoformat()
        with self._connect() as conn:
            cursor = conn.execute(
                """
                INSERT INTO listening_history
                    (track_id, track_name, track_artist, playlist_genre, cluster, status, played_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (track_id, track_name, track_artist, playlist_genre, cluster, status, played_at),
            )
            row_id = cursor.lastrowid
        return {
            "id": row_id,
            "track_id": track_id,
            "track_name": track_name,
            "track_artist": track_artist,
            "playlist_genre": playlist_genre,
            "cluster": cluster,
            "status": status,
            "played_at": played_at,
        }

    def get_history(self, limit: int = 50, status: Optional[str] = None) -> List[Dict]:
        with self._connect() as conn:
            if status:
                rows = conn.execute(
                    """
                    SELECT id, track_id, track_name, track_artist, playlist_genre, cluster, status, played_at
                    FROM listening_history
                    WHERE status = ?
                    ORDER BY id DESC
                    LIMIT ?
                    """,
                    (status, limit),
                ).fetchall()
            else:
                rows = conn.execute(
                    """
                    SELECT id, track_id, track_name, track_artist, playlist_genre, cluster, status, played_at
                    FROM listening_history
                    ORDER BY id DESC
                    LIMIT ?
                    """,
                    (limit,),
                ).fetchall()
        return [dict(r) for r in rows]

    def clear_history(self) -> int:
        with self._connect() as conn:
            cur = conn.execute("DELETE FROM listening_history")
            return cur.rowcount

    def save_track(self, track_id: str) -> None:
        saved_at = datetime.now(timezone.utc).isoformat()
        with self._connect() as conn:
            conn.execute(
                "INSERT OR REPLACE INTO saved_tracks (track_id, saved_at) VALUES (?, ?)",
                (track_id, saved_at),
            )

    def remove_saved_track(self, track_id: str) -> bool:
        with self._connect() as conn:
            cur = conn.execute("DELETE FROM saved_tracks WHERE track_id = ?", (track_id,))
            return cur.rowcount > 0

    def get_saved_track_ids(self) -> List[str]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT track_id FROM saved_tracks ORDER BY saved_at DESC"
            ).fetchall()
        return [r["track_id"] for r in rows]
