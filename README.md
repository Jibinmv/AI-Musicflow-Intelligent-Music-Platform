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
