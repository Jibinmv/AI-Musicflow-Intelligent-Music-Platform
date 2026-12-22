import React from 'react'
import {
  Heart,
  ListMusic,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { usePlayer } from '../context/PlayerContext'
import { formatSeconds } from '../utils/format'
import SongArtwork from './SongArtwork'

const STATUS_BADGE = {
  idle: { text: 'Idle', color: 'text-[#B3B3B3]' },
  loading: { text: 'Loading audio...', color: 'text-amber-400' },
  playing: { text: 'Playing', color: 'text-[#1DB954]' },
  paused: { text: 'Paused', color: 'text-[#B3B3B3]' },
  ended: { text: 'Finished', color: 'text-[#B3B3B3]' },
  error: { text: 'Playback error', color: 'text-red-400' },
}

export default function PlayerBar({ onToggleRightPanel, rightPanelOpen }) {
  const {
    currentSong,
    isPlaying,
    playbackStatus,
    currentTime,
    duration,
    volume,
    setVolume,
    isMuted,
    setIsMuted,
    shuffle,
    setShuffle,
    repeat,
    cycleRepeat,
    queue,
    savedIds,
    togglePlayPause,
    seekTo,
    previousTrack,
    nextTrack,
    toggleSaveTrack,
    inspectSong,
  } = usePlayer()

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0
  const volumePct = isMuted ? 0 : Math.round(volume * 100)
  const statusInfo = STATUS_BADGE[playbackStatus] || STATUS_BADGE.idle
  const isSaved = currentSong ? savedIds.has(currentSong.track_id) : false

  return (
    <footer className="h-24 bg-[#0B0B0B] border-t border-white/10 px-3 sm:px-5 flex items-center justify-between gap-3 shrink-0 z-30">
      {/* Left: Current Track Info */}
      <div className="flex items-center gap-3 min-w-0 w-[30%] max-w-xs">
        {currentSong ? (
          <>
            <button
              type="button"
              onClick={() => inspectSong(currentSong.track_id)}
              className="shrink-0"
              title="Inspect AI Cluster & KNN details"
            >
              <SongArtwork song={currentSong} size="md" isPlaying={isPlaying} />
            </button>
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => inspectSong(currentSong.track_id)}
                className="block text-left w-full text-sm font-semibold text-white hover:underline truncate"
              >
                {currentSong.track_name}
              </button>
              <p className="text-xs text-[#B3B3B3] truncate">{currentSong.track_artist}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/10 text-[#B3B3B3]">
                  Cluster {currentSong.cluster}
                </span>
                <span className={`text-[10px] font-medium ${statusInfo.color}`}>
                  {statusInfo.text}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleSaveTrack(currentSong)}
              title={isSaved ? 'Remove from Your Library' : 'Save to Your Library'}
              className={`p-1.5 rounded-full hover:bg-white/10 transition-colors hidden sm:inline-flex ${
                isSaved ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
              }`}
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#1DB954]' : ''}`} />
            </button>
          </>
        ) : (
          <div className="flex items-center gap-3 text-[#B3B3B3]">
            <div className="w-12 h-12 rounded-lg bg-[#181818] border border-white/10 flex items-center justify-center shrink-0">
              <ListMusic className="w-5 h-5 text-[#1DB954]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">Select a track to stream</p>
              <p className="text-xs text-[#B3B3B3] truncate">AI autoplay ready</p>
            </div>
          </div>
        )}
      </div>

      {/* Center: Playback Controls & Progress */}
      <div className="flex flex-col items-center justify-center flex-1 max-w-xl gap-1.5">
        <div className="flex items-center gap-3 sm:gap-5">
          <button
            type="button"
            onClick={() => setShuffle((s) => !s)}
            title={shuffle ? 'Shuffle: On' : 'Shuffle: Off'}
            className={`p-1.5 rounded-full transition-colors ${
              shuffle ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            <Shuffle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={previousTrack}
            disabled={!currentSong}
            title="Previous track"
            className="p-1.5 rounded-full text-[#B3B3B3] hover:text-white disabled:opacity-40 transition-colors"
          >
            <SkipBack className="w-5 h-5 fill-current" />
          </button>

          <button
            type="button"
            onClick={togglePlayPause}
            disabled={!currentSong}
            title={isPlaying ? 'Pause' : 'Play'}
            className="w-9 h-9 rounded-full bg-white hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center disabled:opacity-40 disabled:hover:scale-100 transition-all shadow"
          >
            {playbackStatus === 'loading' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-4 h-4 fill-black" />
            ) : (
              <Play className="w-4 h-4 fill-black ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={nextTrack}
            disabled={!currentSong && queue.length === 0}
            title="Next track in queue"
            className="p-1.5 rounded-full text-[#B3B3B3] hover:text-white disabled:opacity-40 transition-colors"
          >
            <SkipForward className="w-5 h-5 fill-current" />
          </button>

          <button
            type="button"
            onClick={cycleRepeat}
            title={`Repeat: ${repeat}`}
            className={`p-1.5 rounded-full transition-colors ${
              repeat !== 'off' ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            {repeat === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
          </button>
        </div>

        <div className="w-full flex items-center gap-2.5">
          <span className="text-[11px] tabular-nums text-[#B3B3B3] w-9 text-right">
            {formatSeconds(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.1}
            value={Math.min(currentTime, duration || 100)}
            disabled={!currentSong || !duration}
            onChange={(e) => seekTo(Number(e.target.value))}
            aria-label="Playback progress"
            className="musicflow-range flex-1 h-1 rounded-full"
            style={{
              background: `linear-gradient(to right, #1DB954 ${progressPct}%, #404040 ${progressPct}%)`,
            }}
          />
          <span className="text-[11px] tabular-nums text-[#B3B3B3] w-9">
            {formatSeconds(duration)}
          </span>
        </div>
      </div>

      {/* Right: Volume & Queue Toggle */}
      <div className="flex items-center justify-end gap-2 sm:gap-3 w-[25%] max-w-xs">
        <button
          type="button"
          onClick={onToggleRightPanel}
          title="Toggle Up Next Queue & AI Insights"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
            rightPanelOpen
              ? 'bg-[#1DB954]/20 text-[#1DB954]'
              : 'text-[#B3B3B3] hover:text-white hover:bg-white/10'
          }`}
        >
          <ListMusic className="w-4 h-4" />
          <span className="hidden md:inline">Queue</span>
          {queue.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-[#1DB954] text-black text-[10px] font-bold">
              {queue.length}
            </span>
          )}
        </button>

        <div className="hidden sm:flex items-center gap-2 w-28">
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            title={isMuted ? 'Unmute' : 'Mute'}
            className="text-[#B3B3B3] hover:text-white transition-colors"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={isMuted ? 0 : volume}
            onChange={(e) => {
              const val = Number(e.target.value)
              setVolume(val)
              if (val > 0 && isMuted) setIsMuted(false)
            }}
            aria-label="Volume"
            className="musicflow-range w-full h-1 rounded-full"
            style={{
              background: `linear-gradient(to right, #1DB954 ${volumePct}%, #404040 ${volumePct}%)`,
            }}
          />
        </div>
      </div>
    </footer>
  )
}
