<<<<<<< HEAD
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
=======
# 🎵 AI MusicFlow – Intelligent Music Streaming & Recommendation Platform

**Discover music. Explore similarities. Keep listening.**

AI MusicFlow is an AI-powered music discovery and streaming platform that combines machine learning with an interactive music-player experience. It uses K-Nearest Neighbors (KNN) and K-Means clustering to identify similar songs and generate intelligent music recommendations.

The platform features a persistent music player, automatic next-song playback, an interactive listening queue, song search, and listening history.

## ✨ Key Features

### 🎧 Intelligent Music Recommendations
- KNN-based song recommendations using cosine similarity.
- K-Means clustering for music grouping.
- Recommendations based on audio-feature similarity.
- Duplicate recommendation filtering.
- Similarity scores for recommended tracks.

### ▶️ Music Streaming Experience
- Persistent music player.
- Play, pause, previous and next controls.
- Playback progress and volume controls.
- Shuffle and repeat functionality.
- HTML5 Audio API integration.

### 🔁 Intelligent Autoplay & Queue
- Automatically plays the next queued song when the current song ends.
- Generates further recommendations based on the newly playing song.
- Interactive Up Next queue.
- Add, remove, reorder and skip songs.
- Handles unavailable audio files and empty queues.

### 🔎 Music Discovery
- Search songs by title and artist.
- Explore music by genre.
- Browse recommended and recently played tracks.

### 📚 Listening History
- Track listening activity.
- Record completed and skipped songs.
- Store listening history using SQLite.

## 🧠 Machine Learning

AI MusicFlow integrates trained machine learning models:

| Algorithm | Purpose |
|---|---|
| K-Nearest Neighbors (KNN) | Finds similar songs using cosine distance |
| K-Means Clustering | Groups songs based on audio characteristics |
| StandardScaler | Scales audio features before similarity calculations |

The recommendation engine uses features such as danceability, energy, acousticness, instrumentalness, valence and tempo, depending on the features available in the dataset.

**Important:** The application reuses the existing trained models and their corresponding feature matrix. Dataset row ordering must remain aligned with the saved feature matrix.

## 🛠️ Technology Stack

**Frontend**
- React
- Vite
- JavaScript
- CSS / Tailwind CSS
- Lucide Icons

**Backend**
- Python
- FastAPI
- Pandas
- NumPy
- Scikit-learn
- Joblib

**Database & Playback**
- SQLite
- HTML5 Audio API
- Locally hosted audio files

## 📁 Project Structure

```text
AI_MusicFlow/
│
├── backend/
│   ├── main.py
│   ├── recommender.py
│   ├── database.py
│   ├── schemas.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── context/
│   ├── public/
│   ├── package.json
│   └── index.html
│
├── data/
│   ├── songs_data.csv
│   ├── knn.pkl
│   ├── X_scaled.pkl
│   ├── scaler.pkl
│   ├── kmeans.pkl
│   └── features.pkl
│
├── music/
│   └── README.md
│
├── README.md
└── .gitignore
```

## ⚙️ Installation & Setup

### Prerequisites

- Python 3.10 or later
- Node.js and npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/ai-musicflow-intelligent-music-platform.git
cd ai-musicflow-intelligent-music-platform
```

### 2. Start the backend

Open a terminal:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start FastAPI:

```bash
uvicorn main:app --reload
```

Backend API:

`http://127.0.0.1:8000`

Interactive API documentation:

`http://127.0.0.1:8000/docs`

### 3. Start the frontend

Open a second terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

## 🔌 API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend health check |
| GET | `/api/songs` | Retrieve songs |
| GET | `/api/songs/search?q=` | Search songs |
| GET | `/api/songs/{track_id}` | Get song details |
| GET | `/api/recommendations/{track_id}` | Generate recommendations |
| GET | `/api/genres` | Retrieve genres |
| POST | `/api/history` | Save listening activity |
| GET | `/api/history` | Retrieve listening history |

## 🎼 Audio Library

The project supports locally hosted MP3 and WAV recordings.

Audio availability is checked before a song is added to the automatic playback queue. Songs without an available recording are marked as unavailable.

The metadata and machine learning dataset do not themselves provide commercial music recordings. Only use audio files that you own or are authorized to distribute and stream.

## 🧪 Testing

Test the following before deployment:

- Backend model loading.
- Song search and selection.
- KNN recommendations.
- K-Means cluster information.
- Audio playback controls.
- Automatic next-song playback.
- Queue management.
- Missing audio handling.
- Listening history.
- Responsive frontend behavior.

## 🚀 Future Enhancements

- Multilingual Indian music catalogue.
- Language-aware and cross-language recommendations.
- User accounts and personalized playlists.
- Mood-based music discovery.
- Collaborative filtering.
- Cloud-based music storage.
- Production deployment.

## ⚠️ Important Notes

- Recommendation quality depends on the available dataset and audio features.
- Model files, CSV data and scaled feature matrices must remain correctly aligned.
- Actual playback requires authorized audio recordings.
- Personalization should only be described as implemented when user-specific recommendation logic is actually active.

## 👨‍💻 Author

**Your Name**

AI MusicFlow – Intelligent Music Streaming & Recommendation Platform

Built with Python, Machine Learning, React and FastAPI.

---

*Discover smarter. Listen longer. Explore beyond your playlist.*
>>>>>>> 1b4800a92cdd3efb839b95a68760dff59dc8e058
