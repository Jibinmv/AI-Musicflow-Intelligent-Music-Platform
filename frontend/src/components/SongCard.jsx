import React from 'react'
import { Heart, ListPlus, Pause, Play, Sparkles, VolumeX } from 'lucide-react'
import { usePlayer } from '../context/PlayerContext'
import { formatDuration } from '../utils/format'
import SongArtwork from './SongArtwork'

export default function SongCard({ song, similarityScore = null, compact = false }) {
  const {
    currentSong,
    isPlaying,
    savedIds,
    playSong,
    togglePlayPause,
    addToQueue,
    inspectSong,
    toggleSaveTrack,
  } = usePlayer()

  const isCurrent = currentSong?.track_id === song.track_id
  const isCurrentPlaying = isCurrent && isPlaying
  const isSaved = savedIds.has(song.track_id)

  const handlePrimaryPlay = (e) => {
    e.stopPropagation()
    if (!song.has_audio) {
      inspectSong(song.track_id)
      return
    }
    if (isCurrent) {
      togglePlayPause()
    } else {
      playSong(song)
    }
  }

  if (compact) {
    return (
      <div
        onClick={() => inspectSong(song.track_id)}
        className={`group flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-all duration-200 ${
          isCurrent
            ? 'bg-[#282828] ring-1 ring-[#1DB954]/50'
            : 'bg-[#181818] hover:bg-[#242424]'
        }`}
      >
        <div className="relative">
          <SongArtwork song={song} size="sm" isPlaying={isCurrentPlaying} />
          {song.has_audio && (
            <button
              type="button"
              onClick={handlePrimaryPlay}
              title={isCurrentPlaying ? 'Pause' : 'Play'}
              className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 rounded-md transition-opacity"
            >
              {isCurrentPlaying ? (
                <Pause className="w-5 h-5 text-[#1DB954] fill-[#1DB954]" />
              ) : (
                <Play className="w-5 h-5 text-white fill-white" />
              )}
            </button>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className={`text-sm font-semibold truncate ${isCurrent ? 'text-[#1DB954]' : 'text-white'}`}>
            {song.track_name}
          </p>
          <p className="text-xs text-[#B3B3B3] truncate">{song.track_artist}</p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {similarityScore !== null && (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#1DB954]/15 text-[#1DB954]">
              {similarityScore.toFixed(1)}%
            </span>
          )}
          {!song.has_audio ? (
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white/5 text-[#B3B3B3] border border-white/10">
              Preview unavailable
            </span>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                addToQueue(song)
              }}
              title="Add to Up Next queue"
              className="p-1.5 rounded-full text-[#B3B3B3] hover:text-white hover:bg-white/10 transition-colors"
            >
              <ListPlus className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div
      onClick={() => inspectSong(song.track_id)}
      className={`group relative flex flex-col p-4 rounded-2xl cursor-pointer transition-all duration-200 ${
        isCurrent
          ? 'bg-[#282828] ring-1 ring-[#1DB954]/60 shadow-xl'
          : 'bg-[#181818] hover:bg-[#242424] shadow-md'
      }`}
    >
      <div className="relative mb-3">
        <SongArtwork song={song} size="lg" isPlaying={isCurrentPlaying} />

        {similarityScore !== null && (
          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-xs font-bold bg-black/75 text-[#1DB954] backdrop-blur-sm border border-[#1DB954]/30">
            {similarityScore.toFixed(1)}% match
          </span>
        )}

        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-black/70 text-white/90 backdrop-blur-sm">
          Cluster {song.cluster}
        </span>

        {song.has_audio ? (
          <button
            type="button"
            onClick={handlePrimaryPlay}
            aria-label={isCurrentPlaying ? `Pause ${song.track_name}` : `Play ${song.track_name}`}
            className={`absolute bottom-2.5 right-2.5 w-11 h-11 rounded-full bg-[#1DB954] hover:bg-[#1ED760] text-black flex items-center justify-center shadow-xl transition-all duration-200 hover:scale-105 ${
              isCurrentPlaying ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0'
            }`}
          >
            {isCurrentPlaying ? (
              <Pause className="w-5 h-5 fill-black" />
            ) : (
              <Play className="w-5 h-5 fill-black ml-0.5" />
            )}
          </button>
        ) : (
          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/80 text-[#B3B3B3] text-[11px] font-medium backdrop-blur-sm border border-white/10">
            <VolumeX className="w-3.5 h-3.5 shrink-0" />
            <span>Preview unavailable</span>
          </div>
        )}
      </div>

      <h3 className={`text-sm font-bold truncate mb-0.5 ${isCurrent ? 'text-[#1DB954]' : 'text-white'}`}>
        {song.track_name}
      </h3>
      <p className="text-xs text-[#B3B3B3] truncate mb-3">{song.track_artist}</p>

      <div className="mt-auto pt-2 border-t border-white/5 flex items-center justify-between gap-2 text-[11px] text-[#B3B3B3]">
        <span className="capitalize truncate">
          {song.playlist_genre} • {formatDuration(song.duration_ms)}
        </span>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              inspectSong(song.track_id)
            }}
            title="Inspect AI Recommendations & Cluster"
            className="p-1.5 rounded-full hover:bg-white/10 hover:text-[#1DB954] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              toggleSaveTrack(song)
            }}
            title={isSaved ? 'Remove from Your Library' : 'Save to Your Library'}
            className={`p-1.5 rounded-full hover:bg-white/10 transition-colors ${
              isSaved ? 'text-[#1DB954]' : 'hover:text-white'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#1DB954]' : ''}`} />
          </button>

          {song.has_audio && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                addToQueue(song)
              }}
              title="Add to Up Next Queue"
              className="p-1.5 rounded-full hover:bg-white/10 hover:text-white transition-colors"
            >
              <ListPlus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
