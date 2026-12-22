import React, { useEffect, useState } from 'react'
import { Clock3, Compass, Cpu, Flame, Loader2, Play, Radio, Sparkles } from 'lucide-react'
import SongCard from '../components/SongCard'
import SongArtwork from '../components/SongArtwork'
import { usePlayer } from '../context/PlayerContext'
import { api } from '../services/api'
import { formatRelativeTime, getGenreGradient } from '../utils/format'

export default function HomePage({ onNavigate, onSelectGenre }) {
  const {
    currentSong,
    inspectedSong,
    recommendations,
    recLoading,
    history,
    playSong,
    inspectSong,
  } = usePlayer()

  const [playableStarter, setPlayableStarter] = useState([])
  const [trendingSongs, setTrendingSongs] = useState([])
  const [trendingPlayableOnly, setTrendingPlayableOnly] = useState(true)
  const [genres, setGenres] = useState([])
  const [clusters, setClusters] = useState([])
  const [selectedCluster, setSelectedCluster] = useState(null)
  const [clusterSongs, setClusterSongs] = useState([])
  const [loadingInitial, setLoadingInitial] = useState(true)
  const [loadingTrending, setLoadingTrending] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      setLoadingInitial(true)
      try {
        const [starterRes, genresRes, clustersRes] = await Promise.all([
          api.getSongs({ limit: 8, playableOnly: true, sort: 'popularity' }),
          api.getGenres(),
          api.getClusters(),
        ])
        if (!active) return
        setPlayableStarter(starterRes.items || [])
        setGenres(genresRes || [])
        setClusters(clustersRes || [])

        // Automatically inspect first playable track or latest history track so AI panel is populated
        if (!currentSong && !inspectedSong && starterRes.items?.length > 0) {
          inspectSong(starterRes.items[0].track_id)
        }
      } catch {
        // handled by UI empty states
      } finally {
        if (active) setLoadingInitial(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    async function loadTrending() {
      setLoadingTrending(true)
      try {
        const res = await api.getSongs({
          limit: 10,
          playableOnly: trendingPlayableOnly,
          sort: 'popularity',
        })
        if (active) setTrendingSongs(res.items || [])
      } catch {
        if (active) setTrendingSongs([])
      } finally {
        if (active) setLoadingTrending(false)
      }
    }
    loadTrending()
    return () => {
      active = false
    }
  }, [trendingPlayableOnly])

  const handleClusterSelect = async (clusterId) => {
    if (selectedCluster === clusterId) {
      setSelectedCluster(null)
      setClusterSongs([])
      return
    }
    setSelectedCluster(clusterId)
    try {
      const res = await api.getSongs({ cluster: clusterId, playableOnly: true, limit: 5 })
      setClusterSongs(res.items || [])
    } catch {
      setClusterSongs([])
    }
  }

  const seedSong = currentSong || inspectedSong
  const recentUnique = []
  const seenRecent = new Set()
  for (const h of history) {
    if (!seenRecent.has(h.track_id)) {
      seenRecent.add(h.track_id)
      recentUnique.push(h)
    }
    if (recentUnique.length >= 6) break
  }

  return (
    <div className="space-y-9 pb-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1DB954]/25 via-[#181818] to-[#121212] border border-white/10 p-6 sm:p-8">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/50 border border-[#1DB954]/40 text-xs font-semibold text-[#1DB954]">
            <Radio className="w-3.5 h-3.5" />
            <span>Cosine KNN + K-Means Discovery Engine</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Stream smarter with <span className="text-[#1DB954]">AI MusicFlow</span>
          </h1>
          <p className="text-sm sm:text-base text-[#B3B3B3] leading-relaxed">
            Explore 28,352 Spotify dataset tracks mapped across 6 K-Means audio clusters. Start any
            local preview and let our pre-trained KNN model queue and auto-play the next closest
            sonic matches seamlessly.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {playableStarter.length > 0 && (
              <button
                type="button"
                onClick={() => playSong(playableStarter[0])}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1DB954] hover:bg-[#1ED760] text-black font-bold text-sm shadow-lg hover:scale-[1.02] transition-all"
              >
                <Play className="w-4 h-4 fill-black" />
                <span>Start AI Radio ({playableStarter[0].track_name})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('search')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/15 text-white font-semibold text-sm transition-colors"
            >
              <span>Browse Full Catalog</span>
            </button>
          </div>
        </div>
      </section>

      {/* Recently Played */}
      {recentUnique.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock3 className="w-5 h-5 text-[#1DB954]" />
              <h2 className="text-xl font-bold text-white">Recently Played</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('recent')}
              className="text-xs font-semibold text-[#B3B3B3] hover:text-white uppercase tracking-wider"
            >
              View all
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {recentUnique.map((item) => (
              <div
                key={`${item.id}-${item.track_id}`}
                onClick={() =>
                  item.has_audio ? playSong(item) : inspectSong(item.track_id)
                }
                className="flex items-center gap-3 p-3 rounded-xl bg-[#181818] hover:bg-[#242424] cursor-pointer transition-colors group"
              >
                <SongArtwork song={item} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white truncate group-hover:text-[#1DB954]">
                    {item.track_name}
                  </p>
                  <p className="text-xs text-[#B3B3B3] truncate">{item.track_artist}</p>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${
                      item.status === 'completed'
                        ? 'bg-[#1DB954]/15 text-[#1DB954]'
                        : item.status === 'skipped'
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-white/10 text-[#B3B3B3]'
                    }`}
                  >
                    {item.status}
                  </span>
                  <span className="block text-[10px] text-[#B3B3B3] mt-1">
                    {formatRelativeTime(item.played_at)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recommended For You (Live KNN Model Output) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#1DB954]" />
              <h2 className="text-xl font-bold text-white">Recommended For You</h2>
            </div>
            <p className="text-xs text-[#B3B3B3] mt-0.5">
              {seedSong
                ? `KNN cosine matches for "${seedSong.track_name}" by ${seedSong.track_artist} (Cluster ${seedSong.cluster})`
                : 'Select or play a song to generate real-time KNN recommendations'}
            </p>
          </div>
          {recLoading && <Loader2 className="w-5 h-5 animate-spin text-[#1DB954]" />}
        </div>

        {loadingInitial && recommendations.length === 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-64 rounded-2xl bg-[#181818] animate-pulse" />
            ))}
          </div>
        ) : recommendations.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {recommendations.slice(0, 8).map((rec) => (
              <SongCard key={rec.track_id} song={rec} similarityScore={rec.similarity_score} />
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-[#181818] text-sm text-[#B3B3B3]">
            No active recommendations yet. Click any track below to run the KNN engine.
          </div>
        )}
      </section>

      {/* Trending Music */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-[#1DB954]" />
            <h2 className="text-xl font-bold text-white">Trending Music</h2>
          </div>

          <div className="flex items-center gap-1 bg-[#181818] p-1 rounded-full border border-white/10">
            <button
              type="button"
              onClick={() => setTrendingPlayableOnly(true)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                trendingPlayableOnly ? 'bg-[#1DB954] text-black' : 'text-[#B3B3B3] hover:text-white'
              }`}
            >
              Playable Previews
            </button>
            <button
              type="button"
              onClick={() => setTrendingPlayableOnly(false)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                !trendingPlayableOnly ? 'bg-[#1DB954] text-black' : 'text-[#B3B3B3] hover:text-white'
              }`}
            >
              Full Dataset
            </button>
          </div>
        </div>

        {loadingTrending ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-60 rounded-2xl bg-[#181818] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {trendingSongs.map((song) => (
              <SongCard key={song.track_id} song={song} />
            ))}
          </div>
        )}
      </section>

      {/* Genre Exploration */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-[#1DB954]" />
          <h2 className="text-xl font-bold text-white">Genre Exploration</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {genres.map((g) => (
            <button
              key={g.genre}
              type="button"
              onClick={() => onSelectGenre(g.genre)}
              style={{ background: getGenreGradient(g.genre) }}
              className="relative overflow-hidden rounded-2xl p-4 text-left h-32 flex flex-col justify-between shadow-lg hover:scale-[1.03] transition-transform"
            >
              <div className="absolute inset-0 bg-black/25" />
              <div className="relative z-10">
                <span className="text-lg font-extrabold capitalize text-white block">
                  {g.genre}
                </span>
                <span className="text-[11px] text-white/80">
                  {g.track_count.toLocaleString()} tracks
                </span>
              </div>
              <div className="relative z-10 flex items-center justify-between text-[11px] text-white/90 font-semibold">
                <span>{g.playable_count} playable</span>
                <span>Pop {Math.round(g.avg_popularity)}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* K-Means Cluster Explorer */}
      <section className="space-y-4">
        <div>
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-[#1DB954]" />
            <h2 className="text-xl font-bold text-white">K-Means Audio Clusters</h2>
          </div>
          <p className="text-xs text-[#B3B3B3] mt-0.5">
            Click a cluster computed by the trained K-Means model to audition playable songs from it.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {clusters.map((cl) => {
            const active = selectedCluster === cl.cluster_id
            return (
              <button
                key={cl.cluster_id}
                type="button"
                onClick={() => handleClusterSelect(cl.cluster_id)}
                className={`p-4 rounded-2xl text-left transition-all border ${
                  active
                    ? 'bg-[#242424] border-[#1DB954] shadow-lg'
                    : 'bg-[#181818] border-white/5 hover:bg-[#222222]'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-[#1DB954]">
                    Cluster #{cl.cluster_id}
                  </span>
                  <span className="text-xs text-[#B3B3B3]">
                    {cl.track_count.toLocaleString()} tracks • {cl.playable_count} playable
                  </span>
                </div>
                <p className="text-xs text-white/90 capitalize mb-2">
                  Top genres: {cl.top_genres.join(', ')}
                </p>
                <div className="grid grid-cols-3 gap-2 text-[11px] text-[#B3B3B3]">
                  <span>Energy {(cl.mean_energy * 100).toFixed(0)}%</span>
                  <span>Dance {(cl.mean_danceability * 100).toFixed(0)}%</span>
                  <span>{Math.round(cl.mean_tempo)} BPM</span>
                </div>
              </button>
            )
          })}
        </div>

        {selectedCluster !== null && clusterSongs.length > 0 && (
          <div className="pt-2 space-y-2">
            <h3 className="text-sm font-bold text-white">
              Playable tracks in Cluster #{selectedCluster}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {clusterSongs.map((s) => (
                <SongCard key={s.track_id} song={s} compact />
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
