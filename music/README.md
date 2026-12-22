# AI MusicFlow Local Audio Library

This directory holds locally hosted, legally licensed / royalty-free audio files (`.mp3` or `.wav`) mapped to Spotify dataset `track_id` values via `manifest.json`.

## How `manifest.json` Works

`manifest.json` maps `track_id` keys to relative audio file paths inside `music/`:

```json
{
  "tracks": {
    "<track_id>": {
      "file": "samples/<track_id>.wav",
      "format": "wav",
      "license": "Locally synthesized royalty-free preview",
      "source": "AI MusicFlow local synth generator"
    }
  }
}
```

## Adding Your Own Licensed Audio Files

1. Place your legally licensed `.mp3` or `.wav` file inside `music/` (for example, `music/licensed/my_track.mp3`).
2. Add an entry under `"tracks"` in `music/manifest.json` keyed by the exact `track_id` from `data/songs_data.csv`.
3. Refresh or restart the backend (or reload `/api/songs`) — the backend verifies file existence on disk before marking any track as playable.

Tracks without an entry in `manifest.json` (or whose referenced file is missing on disk) are marked as **"Preview unavailable"** and excluded from automatic queue playback.
