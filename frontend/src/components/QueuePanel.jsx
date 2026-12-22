import React, { useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Cpu,
  GripVertical,
  ListMusic,
  Loader2,
  Play,
  Plus,
  Sparkles,
  Trash2,
  VolumeX,
  X,
} from 'lucide-react'
import { usePlayer } from '../context/PlayerContext'
import { api } from '../services/api'
import { formatMusicalKey } from '../utils/format'
import SongArtwork from './SongArtwork'

function FeatureBar({ label, value }) {
  const pct = Math.max(0, Math.min(100, Math.round((value || 0) * 100)))
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[11px]">
        <span className="text-[#B3B3B3]">{label}</span>
        <span className="text-white font-medium tabular-nums">{pct}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
        <div className="h-full bg-[#1DB954] rounded-full" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export default function QueuePanel({ isOpen, onClose }) {
  const {
    currentSong,
    inspectedSong,
    isPlaying,
    queue,
    recommendations,
    recMessage,
    recLoading,
    playSong,
    addToQueue,
    removeFromQueue,
    reorderQueue,
    playFromQueue,
    clearQueue,
    inspectSong,
  } = usePlayer()

  const [tab, setTab] = useState('queue') // queue | insights
  const [dragIndex, setDragIndex] = useState(null)
  const [manualQuery, setManualQuery] = useState('')
  const [manualResults, setManualResults] = useState([])
  const [searchingManual, setSearchingManual] = useState(false)

  const activeDetails = inspectedSong || currentSong

  const handleManualSearch = async (e) => {
    e.preventDefault()
    if (!manualQuery.trim()) return
    setSearchingManual(true)
    try {
      const res = await api.searchSongs({ q: manualQuery.trim(), playableOnly: true, limit: 6 })
      setManualResults(res.items || [])
    } catch {
      setManualResults([])
    } finally {
      setSearchingManual(false)
    }
  }

  if (!isOpen) return null

  const nextSong = queue.length > 0 ? queue[0] : null
  const remainingQueue = queue.slice(1)

  return (
    <aside className="fixed lg:static inset-y-0 right-0 z-40 w-80 xl:w-96 bg-[#0F0F0F] border-l border-white/10 flex flex-col shrink-0 shadow-2xl lg:shadow-none">
      {/* Header Tabs */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-1 bg-[#181818] p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setTab('queue')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'queue' ? 'bg-[#282828] text-white' : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            <ListMusic className="w-3.5 h-3.5 text-[#1DB954]" />
            <span>Up Next ({queue.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('insights')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'insights' ? 'bg-[#282828] text-white' : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#1DB954]" />
            <span>AI Insights</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="lg:hidden p-1.5 rounded-lg text-[#B3B3B3] hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {tab === 'queue' ? (
          <>
            {/* Now Playing */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#B3B3B3] mb-2">
                Now Playing
              </h3>
              {currentSong ? (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#181818] border border-[#1DB954]/30">
                  <SongArtwork song={currentSong} size="sm" isPlaying={isPlaying} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#1DB954] truncate">
                      {currentSong.track_name}
                    </p>
                    <p className="text-xs text-[#B3B3B3] truncate">{currentSong.track_artist}</p>
                    <span className="inline-block mt-1 text-[10px] text-white/60">
                      Cluster {currentSong.cluster} • {currentSong.playlist_genre}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#B3B3B3] bg-[#181818] p-3 rounded-xl">
                  Nothing playing yet. Pick any playable track to start AI autoplay.
                </p>
              )}
            </div>

            {/* Next Recommended Song */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#B3B3B3]">
                  Next Recommended Song
                </h3>
                {queue.length > 0 && (
                  <button
                    type="button"
                    onClick={clearQueue}
                    className="text-[11px] text-[#B3B3B3] hover:text-red-400 transition-colors"
                  >
                    Clear queue
                  </button>
                )}
              </div>

              {recLoading && queue.length === 0 ? (
                <div className="flex items-center gap-2 text-xs text-[#B3B3B3] p-3 rounded-xl bg-[#181818]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#1DB954]" />
                  <span>Computing KNN recommendations...</span>
                </div>
              ) : nextSong ? (
                <div className="p-3 rounded-xl bg-gradient-to-br from-[#1DB954]/15 to-[#181818] border border-[#1DB954]/35">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#1DB954] text-black">
                      #1 Auto-Plays Next
                    </span>
                    {typeof nextSong.similarity_score === 'number' && (
                      <span className="text-[11px] font-semibold text-[#1DB954]">
                        {nextSong.similarity_score.toFixed(1)}% match
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <SongArtwork song={nextSong} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white truncate">
                        {nextSong.track_name}
                      </p>
                      <p className="text-xs text-[#B3B3B3] truncate">{nextSong.track_artist}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => playFromQueue(0)}
                        title="Skip to this song now"
                        className="p-1.5 rounded-full bg-[#1DB954] text-black hover:bg-[#1ED760]"
                      >
                        <Play className="w-3.5 h-3.5 fill-black" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromQueue(nextSong.queueUid)}
                        title="Remove from queue"
                        className="p-1.5 rounded-full text-[#B3B3B3] hover:text-red-400 hover:bg-white/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-[#B3B3B3] bg-[#181818] p-3 rounded-xl space-y-1">
                  <p>No upcoming songs in the queue.</p>
                  {recMessage && <p className="text-amber-300/90">{recMessage}</p>}
                </div>
              )}
            </div>

            {/* Remaining Songs in Queue */}
            {remainingQueue.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#B3B3B3] mb-2">
                  Up Next ({remainingQueue.length} more)
                </h3>
                <div className="space-y-1.5">
                  {remainingQueue.map((item, offsetIdx) => {
                    const actualIndex = offsetIdx + 1
                    return (
                      <div
                        key={item.queueUid}
                        draggable
                        onDragStart={() => setDragIndex(actualIndex)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragIndex !== null && dragIndex !== actualIndex) {
                            reorderQueue(dragIndex, actualIndex)
                          }
                          setDragIndex(null)
                        }}
                        className="group flex items-center gap-2 p-2 rounded-xl bg-[#181818] hover:bg-[#242424] transition-colors"
                      >
                        <GripVertical className="w-3.5 h-3.5 text-white/30 cursor-grab shrink-0" />
                        <span className="text-[11px] font-bold text-[#B3B3B3] w-5 text-center shrink-0">
                          {actualIndex + 1}
                        </span>
                        <SongArtwork song={item} size="xs" />
                        <button
                          type="button"
                          onClick={() => playFromQueue(actualIndex)}
                          className="min-w-0 flex-1 text-left"
                          title="Skip to this song"
                        >
                          <p className="text-xs font-semibold text-white truncate group-hover:text-[#1DB954]">
                            {item.track_name}
                          </p>
                          <p className="text-[11px] text-[#B3B3B3] truncate">
                            {item.track_artist}
                            {typeof item.similarity_score === 'number'
                              ? ` • ${item.similarity_score.toFixed(0)}%`
                              : ' • Manual'}
                          </p>
                        </button>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => reorderQueue(actualIndex, actualIndex - 1)}
                            title="Move up"
                            className="p-1 rounded text-[#B3B3B3] hover:text-white hover:bg-white/10"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => reorderQueue(actualIndex, actualIndex + 1)}
                            disabled={actualIndex >= queue.length - 1}
                            title="Move down"
                            className="p-1 rounded text-[#B3B3B3] hover:text-white hover:bg-white/10 disabled:opacity-30"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromQueue(item.queueUid)}
                            title="Remove"
                            className="p-1 rounded text-[#B3B3B3] hover:text-red-400 hover:bg-white/10"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Quick Add Playable Song to Queue */}
            <div className="pt-2 border-t border-white/10">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#B3B3B3] mb-2">
                Add Playable Song Manually
              </h3>
              <form onSubmit={handleManualSearch} className="flex gap-1.5">
                <input
                  type="text"
                  value={manualQuery}
                  onChange={(e) => setManualQuery(e.target.value)}
                  placeholder="Search playable tracks..."
                  className="flex-1 bg-[#181818] border border-white/10 focus:border-[#1DB954] rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-[#B3B3B3] outline-none"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-[#282828] hover:bg-[#1DB954] hover:text-black text-xs font-semibold transition-colors"
                >
                  {searchingManual ? '...' : 'Find'}
                </button>
              </form>
              {manualResults.length > 0 && (
                <div className="mt-2 space-y-1">
                  {manualResults.map((s) => (
                    <div
                      key={s.track_id}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#181818] text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-white truncate">{s.track_name}</p>
                        <p className="text-[11px] text-[#B3B3B3] truncate">{s.track_artist}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => addToQueue(s)}
                        className="p-1 rounded-full bg-[#1DB954]/20 text-[#1DB954] hover:bg-[#1DB954] hover:text-black shrink-0"
                        title="Add to queue"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          /* AI Insights Tab */
          <>
            {activeDetails ? (
              <div className="space-y-5">
                <div className="p-3.5 rounded-2xl bg-[#181818] border border-white/10 space-y-3">
                  <div className="flex items-center gap-3">
                    <SongArtwork song={activeDetails} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-white truncate">
                        {activeDetails.track_name}
                      </p>
                      <p className="text-xs text-[#B3B3B3] truncate">
                        {activeDetails.track_artist}
                      </p>
                    </div>
                  </div>

                  {!activeDetails.has_audio && (
                    <div className="flex items-center gap-2 text-xs text-[#B3B3B3] bg-black/40 px-2.5 py-1.5 rounded-lg border border-white/10">
                      <VolumeX className="w-3.5 h-3.5 shrink-0" />
                      <span>Preview unavailable (AI features still active)</span>
                    </div>
                  )}

                  {activeDetails.cluster_summary && (
                    <div className="p-3 rounded-xl bg-black/40 border border-[#1DB954]/25 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-[#1DB954]">
                          <Cpu className="w-3.5 h-3.5" />
                          K-Means Cluster #{activeDetails.cluster}
                        </span>
                        <span className="text-[11px] text-[#B3B3B3]">
                          {activeDetails.cluster_summary.track_count.toLocaleString()} songs
                        </span>
                      </div>
                      <p className="text-[11px] text-[#B3B3B3]">
                        Top genres:{' '}
                        <span className="text-white capitalize">
                          {activeDetails.cluster_summary.top_genres.join(', ')}
                        </span>
                      </p>
                      <p className="text-[11px] text-[#B3B3B3]">
                        Cluster avg tempo:{' '}
                        <span className="text-white">
                          {activeDetails.cluster_summary.mean_tempo} BPM
                        </span>
                      </p>
                    </div>
                  )}

                  {activeDetails.features && (
                    <div className="space-y-2 pt-1">
                      <div className="flex justify-between text-[11px] text-[#B3B3B3]">
                        <span>Tempo: {Math.round(activeDetails.features.tempo)} BPM</span>
                        <span>
                          Key: {formatMusicalKey(activeDetails.features.key, activeDetails.features.mode)}
                        </span>
                      </div>
                      <FeatureBar label="Danceability" value={activeDetails.features.danceability} />
                      <FeatureBar label="Energy" value={activeDetails.features.energy} />
                      <FeatureBar label="Valence (Mood)" value={activeDetails.features.valence} />
                      <FeatureBar label="Acousticness" value={activeDetails.features.acousticness} />
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#B3B3B3] mb-2">
                    KNN Cosine Nearest Neighbors
                  </h3>
                  {recLoading ? (
                    <div className="flex items-center gap-2 text-xs text-[#B3B3B3]">
                      <Loader2 className="w-4 h-4 animate-spin text-[#1DB954]" />
                      <span>Querying KNN model...</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {recommendations.map((rec) => (
                        <div
                          key={rec.track_id}
                          onClick={() => (rec.has_audio ? playSong(rec) : inspectSong(rec.track_id))}
                          className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#181818] hover:bg-[#242424] cursor-pointer transition-colors"
                        >
                          <SongArtwork song={rec} size="xs" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-white truncate">
                              {rec.track_name}
                            </p>
                            <p className="text-[11px] text-[#B3B3B3] truncate">
                              {rec.track_artist} • Cluster {rec.cluster}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="block text-[11px] font-bold text-[#1DB954]">
                              {rec.similarity_score.toFixed(1)}%
                            </span>
                            <span className="block text-[10px] text-[#B3B3B3]">
                              {rec.has_audio ? 'Playable' : 'No preview'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#B3B3B3] bg-[#181818] p-4 rounded-xl">
                Select or play any song to inspect its K-Means cluster and KNN cosine similarity neighbors.
              </p>
            )}
          </>
        )}
      </div>
    </aside>
  )
}
