import React, { useEffect, useState } from 'react'
import { Disc3, Heart, Library, Loader2, Music } from 'lucide-react'
import SongCard from '../components/SongCard'
import { usePlayer } from '../context/PlayerContext'
import { api } from '../services/api'

export default function LibraryPage() {
  const { savedTracks, refreshLibrary } = usePlayer()
  const [tab, setTab] = useState('playable') // playable | saved
  const [playableSongs, setPlayableSongs] = useState([])
  const [totalPlayable, setTotalPlayable] = useState(0)
  const [loadingPlayable, setLoadingPlayable] = useState(true)

  useEffect(() => {
    refreshLibrary()
    let active = true
    async function loadPlayable() {
      setLoadingPlayable(true)
      try {
        const res = await api.getSongs({ limit: 100, playableOnly: true, sort: 'popularity' })
        if (!active) return
        setPlayableSongs(res.items || [])
        setTotalPlayable(res.total || 0)
      } catch {
        // ignore
      } finally {
        if (active) setLoadingPlayable(false)
      }
    }
    loadPlayable()
    return () => {
      active = false
    }
  }, [refreshLibrary])

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Library className="w-7 h-7 text-[#1DB954]" />
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Your Library</h1>
          </div>
          <p className="text-xs text-[#B3B3B3] mt-1">
            Browse locally hosted playable audio tracks or your saved SQLite favorites.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-[#181818] p-1 rounded-full border border-white/10">
          <button
            type="button"
            onClick={() => setTab('playable')}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              tab === 'playable' ? 'bg-[#1DB954] text-black' : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            <span>Playable Audio ({totalPlayable})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('saved')}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              tab === 'saved' ? 'bg-[#1DB954] text-black' : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Saved Songs ({savedTracks.length})</span>
          </button>
        </div>
      </div>

      {tab === 'playable' ? (
        loadingPlayable ? (
          <div className="flex items-center gap-2 text-sm text-[#B3B3B3]">
            <Loader2 className="w-5 h-5 animate-spin text-[#1DB954]" />
            <span>Loading local audio manifest...</span>
          </div>
        ) : playableSongs.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {playableSongs.map((song) => (
              <SongCard key={song.track_id} song={song} />
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-2xl bg-[#181818] text-center text-sm text-[#B3B3B3]">
            No local audio files found in music/manifest.json.
          </div>
        )
      ) : savedTracks.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {savedTracks.map((song) => (
            <SongCard key={song.track_id} song={song} />
          ))}
        </div>
      ) : (
        <div className="p-10 rounded-2xl bg-[#181818] text-center space-y-2">
          <Disc3 className="w-10 h-10 text-[#1DB954] mx-auto opacity-80" />
          <p className="text-base font-semibold text-white">No saved tracks yet</p>
          <p className="text-xs text-[#B3B3B3]">
            Click the heart icon on any song card or in the bottom player to save it here.
          </p>
        </div>
      )}
    </div>
  )
}
