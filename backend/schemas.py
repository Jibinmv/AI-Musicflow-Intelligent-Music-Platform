from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class AudioFeatures(BaseModel):
    danceability: float
    energy: float
    key: int
    loudness: float
    mode: int
    speechiness: float
    acousticness: float
    instrumentalness: float
    liveness: float
    valence: float
    tempo: float
    duration_ms: int


class ClusterSummary(BaseModel):
    cluster_id: int
    track_count: int
    playable_count: int
    top_genres: List[str]
    mean_danceability: float
    mean_energy: float
    mean_valence: float
    mean_acousticness: float
    mean_tempo: float


class SongSummary(BaseModel):
    track_id: str
    track_name: str
    track_artist: str
    track_popularity: int
    track_album_name: str
    track_album_release_date: str
    playlist_genre: str
    playlist_subgenre: str
    duration_ms: int
    cluster: int
    has_audio: bool
    audio_url: Optional[str] = None
    audio_license: Optional[str] = None


class SongDetail(SongSummary):
    track_album_id: str
    playlist_name: str
    playlist_id: str
    features: AudioFeatures
    cluster_summary: ClusterSummary


class SongListResponse(BaseModel):
    total: int
    offset: int
    limit: int
    items: List[SongSummary]


class RecommendationItem(SongSummary):
    similarity_score: float
    cosine_distance: float
    rank: int


class RecommendationResponse(BaseModel):
    source_song: SongDetail
    total_returned: int
    playable_only: bool
    message: Optional[str] = None
    recommendations: List[RecommendationItem]


class GenreSummary(BaseModel):
    genre: str
    track_count: int
    playable_count: int
    subgenres: List[str]
    avg_popularity: float


class HistoryEntryCreate(BaseModel):
    track_id: str = Field(..., min_length=1)
    track_name: Optional[str] = None
    track_artist: Optional[str] = None
    status: str = Field(..., pattern="^(started|completed|skipped)$")


class HistoryEntry(BaseModel):
    id: int
    track_id: str
    track_name: str
    track_artist: str
    playlist_genre: Optional[str] = None
    cluster: Optional[int] = None
    duration_ms: Optional[int] = None
    status: str
    played_at: str
    has_audio: bool = False
    audio_url: Optional[str] = None


class HistoryResponse(BaseModel):
    total: int
    items: List[HistoryEntry]


class LibraryResponse(BaseModel):
    total: int
    items: List[SongSummary]


class HealthResponse(BaseModel):
    status: str
    dataset_rows: int
    feature_columns: List[str]
    x_scaled_shape: List[int]
    n_clusters: int
    knn_metric: str
    playable_tracks_available: int
    database_status: str
