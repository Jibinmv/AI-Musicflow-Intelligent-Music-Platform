
import streamlit as st
import pandas as pd
import joblib
import html

# ==========================================
# 1. PAGE CONFIGURATION
# ==========================================

st.set_page_config(
    page_title="Spotify Music Discovery",
    page_icon="🎵",
    layout="wide",
    initial_sidebar_state="expanded"
)


# ==========================================
# 2. SPOTIFY GREEN THEME
# ==========================================

st.markdown("""
<style>

.stApp {
    background-color: #121212;
    color: #FFFFFF;
}

[data-testid="stHeader"] {
    background-color: #121212;
}

.block-container {
    max-width: 1200px;
    padding-top: 2rem;
    padding-bottom: 3rem;
}

h1 {
    color: #1DB954 !important;
    font-weight: 800 !important;
}

h2, h3 {
    color: #FFFFFF !important;
}

[data-testid="stSidebar"] {
    background-color: #080808;
}

[data-testid="stSidebar"] h1 {
    color: #1DB954 !important;
}

.stButton > button {
    background-color: #1DB954;
    color: #000000 !important;
    border: none;
    border-radius: 30px;
    font-weight: bold;
    padding: 12px 25px;
    width: 100%;
}

.stButton > button:hover {
    background-color: #1ed760;
    color: #000000 !important;
}

div[data-baseweb="select"] > div {
    background-color: #282828;
    border: 1px solid #1DB954;
    border-radius: 10px;
}

.song-card {
    background-color: #242424;
    border-radius: 14px;
    padding: 20px;
    margin: 12px 0;
    border-left: 5px solid #1DB954;
}

.song-title {
    color: #1DB954;
    font-size: 20px;
    font-weight: bold;
    margin-bottom: 7px;
}

.song-artist {
    color: #B3B3B3;
    font-size: 15px;
    margin-bottom: 12px;
}

.song-details {
    color: #FFFFFF;
    font-size: 13px;
    margin-bottom: 10px;
}

.similarity {
    color: #1DB954;
    font-size: 15px;
    font-weight: bold;
}

.metric-card {
    background-color: #242424;
    padding: 20px;
    border-radius: 12px;
    text-align: center;
    min-height: 100px;
}

.metric-value {
    color: #1DB954;
    font-size: 20px;
    font-weight: bold;
    overflow-wrap: anywhere;
}

.metric-label {
    color: #B3B3B3;
    font-size: 13px;
}

hr {
    border-color: #333333;
}

</style>
""", unsafe_allow_html=True)


# ==========================================
# 3. LOAD DATA AND MODELS
# ==========================================

@st.cache_resource
def load_models():

    songs = pd.read_csv("songs_data.csv")

    knn = joblib.load("knn.pkl")

    X_scaled = joblib.load("X_scaled.pkl")

    if len(songs) != len(X_scaled):
        raise ValueError(
            "songs_data.csv and X_scaled.pkl "
            "have different row counts."
        )

    required_columns = [
        "track_name",
        "track_artist",
        "cluster"
    ]

    missing = [
        col for col in required_columns
        if col not in songs.columns
    ]

    if missing:
        raise ValueError(
            f"Missing columns in songs_data.csv: {missing}"
        )

    return songs, knn, X_scaled


try:

    songs, knn, X_scaled = load_models()

except Exception as e:

    st.error(f"Unable to load the recommendation model: {e}")

    st.info(
        "Make sure app.py, songs_data.csv, knn.pkl "
        "and X_scaled.pkl are in the same folder."
    )

    st.stop()


# ==========================================
# 4. HEADER
# ==========================================

st.markdown("# 🎵 SPOTIFY MUSIC DISCOVERY")

st.markdown(
    "Discover your next favourite song with "
    "AI-powered music recommendations."
)

st.markdown("---")


# ==========================================
# 5. SIDEBAR
# ==========================================

with st.sidebar:

    st.markdown("# 🎧 Spotify")

    st.markdown("### Music Recommender")

    st.divider()

    st.markdown("**How it works**")

    st.write("1. Choose your favourite song")

    st.write("2. Analyze its audio features")

    st.write("3. Find similar songs using KNN")

    st.write("4. Discover new music")

    st.divider()

    st.markdown("### 📊 Dataset Information")

    st.metric("Total Songs", f"{len(songs):,}")

    if "playlist_genre" in songs.columns:

        st.metric(
            "Music Genres",
            songs["playlist_genre"].nunique()
        )

    st.divider()

    st.caption("Powered by K-Means and KNN")


# ==========================================
# 6. SONG SELECTION
# ==========================================

st.subheader("🔍 Choose Your Song")


def song_label(i):

    row = songs.iloc[i]

    return (
        f"{row['track_name']} — "
        f"{row['track_artist']}"
    )


song_index = st.selectbox(
    "Select a song from the Spotify dataset",

    options=range(len(songs)),

    format_func=song_label
)


number = st.slider(
    "Number of recommendations",

    min_value=3,

    max_value=10,

    value=5
)


# ==========================================
# 7. RECOMMENDATION BUTTON
# ==========================================

if st.button("✨ FIND MY MUSIC"):

    selected = songs.iloc[song_index]

    # Find similar songs

    distances, indices = knn.kneighbors(
        X_scaled[song_index].reshape(1, -1),

        n_neighbors=min(number + 1, len(songs))
    )


    # ======================================
    # SELECTED SONG DETAILS
    # ======================================

    st.divider()

    st.subheader("🎶 Your Selected Song")

    col1, col2, col3 = st.columns(3)

    with col1:

        st.markdown(
            '<div class="metric-card">'
            f'<div class="metric-value">'
            f'{html.escape(str(selected["track_name"]))}'
            '</div>'
            '<div class="metric-label">Selected Song</div>'
            '</div>',
            unsafe_allow_html=True
        )

    with col2:

        st.markdown(
            '<div class="metric-card">'
            f'<div class="metric-value">'
            f'{html.escape(str(selected["track_artist"]))}'
            '</div>'
            '<div class="metric-label">Artist</div>'
            '</div>',
            unsafe_allow_html=True
        )

    with col3:

        st.markdown(
            '<div class="metric-card">'
            f'<div class="metric-value">'
            f'{html.escape(str(selected["cluster"]))}'
            '</div>'
            '<div class="metric-label">AI Cluster</div>'
            '</div>',
            unsafe_allow_html=True
        )


    # ======================================
    # GENERATE RECOMMENDATIONS
    # ======================================

    st.divider()

    st.subheader("💚 Songs You May Love")

    results = []

    seen = {song_index}

    for idx, distance in zip(indices[0], distances[0]):

        if idx in seen:
            continue

        seen.add(idx)

        row = songs.iloc[idx]

        similarity = max(0, 1 - float(distance)) * 100

        results.append({
            "Song": row["track_name"],
            "Artist": row["track_artist"],
            "Genre": row.get("playlist_genre", "Unknown"),
            "Cluster": row["cluster"],
            "Similarity": similarity
        })

        if len(results) == number:
            break


    # ======================================
    # DISPLAY RECOMMENDATION CARDS
    # ======================================

    if results:

        for i, song in enumerate(results, 1):

            song_name = html.escape(str(song["Song"]))

            artist_name = html.escape(str(song["Artist"]))

            genre_name = html.escape(str(song["Genre"]))

            cluster_name = html.escape(str(song["Cluster"]))

            similarity = song["Similarity"]

            card = (
                '<div class="song-card">'
                '<div class="song-title">'
                f'🎵 {i}. {song_name}'
                '</div>'
                '<div class="song-artist">'
                f'{artist_name}'
                '</div>'
                '<div class="song-details">'
                f'Genre: {genre_name}'
                ' &nbsp; | &nbsp; '
                f'Cluster: {cluster_name}'
                '</div>'
                '<div class="similarity">'
                f'Similarity: {similarity:.1f}%'
                '</div>'
                '</div>'
            )

            st.markdown(
                card,
                unsafe_allow_html=True
            )

    else:

        st.warning("No recommendations found.")


# ==========================================
# 8. FOOTER
# ==========================================

st.divider()

st.markdown(
    """
    <div style="
        text-align:center;
        color:#B3B3B3;
        padding:20px;
    ">
        🎵 Spotify Music Recommendation System
        <br>
        Machine Learning Project | K-Means + KNN
    </div>
    """,
    unsafe_allow_html=True
)
