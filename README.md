# AI MusicFlow — Intelligent Music Streaming & Recommendation Platform

AI MusicFlow is a Spotify-inspired full-stack music streaming and discovery platform powered by your pre-trained **K-Means** (`kmeans.pkl`) and **Cosine KNN** (`knn.pkl`) models over the 28,352-track Spotify dataset (`songs_data.csv`).

## Project Structure

```text
spotify_app/
├── backend/
│   ├── main.py            # FastAPI application, audio streaming, history & library endpoints
│   ├── recommender.py     # Model loader & KNN/K-Means recommendation engine (preserves CSV/X_scaled alignment)
│   ├── database.py        # SQLite persistence for listening history & saved songs
│   ├── schemas.py         # Pydantic response/request schemas
│   └── requirements.txt   # Python backend dependencies
├── frontend/
│   ├── src/
│   │   ├── components/    # PlayerBar, QueuePanel, Sidebar, SongCard, SongArtwork
│   │   ├── context/       # PlayerContext (HTML5 Audio playback, intelligent autoplay, queue state)
│   │   ├── pages/         # HomePage, SearchPage, LibraryPage, RecentlyPlayedPage
│   │   ├── services/      # FastAPI REST client
│   │   └── utils/         # Formatters & deterministic visual helpers
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── data/                  # Verified copies of songs_data.csv, knn.pkl, X_scaled.pkl, scaler.pkl, kmeans.pkl, features.pkl
├── music/
│   ├── manifest.json      # Maps dataset track_ids to local licensed/royalty-free MP3 or WAV files
│   ├── samples/           # Locally generated 10s royalty-free WAV audio previews for 126 tracks
│   └── README.md          # Instructions for adding licensed audio files
├── app.py                 # Original Streamlit prototype (preserved)
├── .gitignore
└── README.md
```

## Machine Learning Architecture

- **Pre-trained Models Reused As-Is**: `data/knn.pkl` (`NearestNeighbors(metric='cosine')`), `data/kmeans.pkl` (`KMeans(n_clusters=6)`), `data/scaler.pkl` (`StandardScaler`), `data/features.pkl` (12 audio features), `data/X_scaled.pkl` (`(28352, 12)`), and `data/songs_data.csv` (`28,352` rows).
- **Strict Row Alignment**: `songs_data.csv` is loaded without mutating row order so positional row index `i` maps 1-to-1 to `X_scaled[i]` and `knn`.
- **Honest Availability**: Only tracks mapped in `music/manifest.json` whose audio files exist on disk are marked playable. Unmapped tracks clearly display **"Preview unavailable"** and are excluded from automatic queue playback, while still supporting K-Means cluster inspection and KNN similarity discovery.

## Setup & Run Instructions

### 1. Backend (FastAPI)

```powershell
cd C:\spotify_app\backend
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000
```

API docs will be available at `http://127.0.0.1:8000/docs`.

### 2. Frontend (React + Vite)

```powershell
cd C:\spotify_app\frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser (Vite proxies `/api/*` requests to `http://127.0.0.1:8000`).

## Remaining Limitations

- **Audio Coverage**: The original `songs_data.csv` contains metadata and audio features rather than licensed audio recordings. Locally synthesized 10-second WAV previews are included for 126 tracks across all 6 genres and 6 clusters; the remaining 28,226 tracks display **"Preview unavailable"** unless you map licensed `.mp3` or `.wav` files in `music/manifest.json`.
- **Static Pre-trained Models**: Listening history (`completed`, `skipped`, `started`) and saved tracks are stored in SQLite (`backend/musicflow.db`) separately from `knn.pkl` and `kmeans.pkl`. The models are not retrained from user history.
- **Album Artwork**: `songs_data.csv` includes `track_album_id` and `track_album_name` without external image URLs, so the UI renders deterministic genre-colored artwork tiles instead of fetching external images.
