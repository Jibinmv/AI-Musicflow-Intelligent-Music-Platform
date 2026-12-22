import React, { useEffect } from 'react'
import { Clock3, Play, Sparkles, Trash2 } from 'lucide-react'
import SongArtwork from '../components/SongArtwork'
import { usePlayer } from '../context/PlayerContext'
import { api } from '../services/api'
import { formatRelativeTime } from '../utils/format'

export default function RecentlyPlayedPage() {
  const { history, refreshHistory, playSong, inspectSong, showToast } = usePlayer()

  useEffect(() => {
    refreshHistory()
  }, [refreshHistory])

  const handleClear = async () => {
    try {
      await api.clearHistory()
      await refreshHistory()
      showToast('Cleared listening history')
    } catch (err) {
      showToast(err.message || 'Unable to clear history', 'error')
    }
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Clock3 className="w-7 h-7 text-[#1DB954]" />
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Recently Played</h1>
          </div>
          <p className="text-xs text-[#B3B3B3] mt-1">
            SQLite listening log tracking started, completed, and skipped playback events. Note:
            logged separately from the frozen pre-trained KNN/K-Means models.
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#242424] hover:bg-red-500/20 hover:text-red-300 text-xs font-semibold text-[#B3B3B3] border border-white/10 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#181818] text-center space-y-2">
          <p className="text-base font-semibold text-white">No listening history recorded yet</p>
          <p className="text-xs text-[#B3B3B3]">
            Play songs from Home, Search, or Your Library to record listening timestamps and
            completion statuses here.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#181818] border border-white/5 overflow-hidden">
          <div className="divide-y divide-white/5">
            {history.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#222222] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <SongArtwork song={entry} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{entry.track_name}</p>
                    <p className="text-xs text-[#B3B3B3] truncate">
                      {entry.track_artist}
                      {entry.playlist_genre ? ` • ${entry.playlist_genre}` : ''}
                      {entry.cluster !== null && entry.cluster !== undefined
                        ? ` • Cluster ${entry.cluster}`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full capitalize ${
                      entry.status === 'completed'
                        ? 'bg-[#1DB954]/15 text-[#1DB954]'
                        : entry.status === 'skipped'
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-white/10 text-[#B3B3B3]'
                    }`}
                  >
                    {entry.status}
                  </span>

                  <span className="text-xs text-[#B3B3B3] hidden sm:inline w-20 text-right">
                    {formatRelativeTime(entry.played_at)}
                  </span>

                  <button
                    type="button"
                    onClick={() => inspectSong(entry.track_id)}
                    title="Inspect AI Recommendations"
                    className="p-2 rounded-full text-[#B3B3B3] hover:text-[#1DB954] hover:bg-white/10"
                  >
                    <Sparkles className="w-4 h-4" />
                  </button>

                  {entry.has_audio ? (
                    <button
                      type="button"
                      onClick={() => playSong(entry)}
                      title="Play again"
                      className="p-2 rounded-full bg-[#1DB954] text-black hover:bg-[#1ED760]"
                    >
                      <Play className="w-3.5 h-3.5 fill-black" />
                    </button>
                  ) : (
                    <span className="text-[10px] text-[#B3B3B3] px-2">Preview unavailable</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
