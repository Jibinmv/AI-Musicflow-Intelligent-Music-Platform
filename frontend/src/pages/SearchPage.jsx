import React, { useEffect, useState } from 'react'
import { Filter, Loader2, Search, X } from 'lucide-react'
import SongCard from '../components/SongCard'
import { api } from '../services/api'

export default function SearchPage({ initialGenre = '', onGenreChange }) {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [genre, setGenre] = useState(initialGenre)
  const [playableOnly, setPlayableOnly] = useState(false)
  const [genres, setGenres] = useState([])
  const [results, setResults] = useState([])
  const [total, setTotal] = useState(0)
  const [offset, setOffset] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const PAGE_SIZE = 24

  useEffect(() => {
    setGenre(initialGenre)
    setOffset(0)
  }, [initialGenre])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query)
      setOffset(0)
    }, 260)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    api
      .getGenres()
      .then((g) => setGenres(g || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    let active = true
    async function runSearch() {
      setLoading(true)
      setError(null)
      try {
        const res = await api.searchSongs({
          q: debouncedQuery,
          genre,
          playableOnly,
          offset,
          limit: PAGE_SIZE,
        })
        if (!active) return
        setResults((prev) => (offset === 0 ? res.items || [] : [...prev, ...(res.items || [])]))
        setTotal(res.total || 0)
      } catch (err) {
        if (active) setError(err.message || 'Search failed')
      } finally {
        if (active) setLoading(false)
      }
    }
    runSearch()
    return () => {
      active = false
    }
  }, [debouncedQuery, genre, playableOnly, offset])

  const handleGenreSelect = (selected) => {
    const next = selected === genre ? '' : selected
    setGenre(next)
    setOffset(0)
    onGenreChange?.(next)
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="space-y-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Search Catalog</h1>

        {/* Search bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-[#B3B3B3] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by song title, artist, or album..."
              className="w-full bg-[#242424] border border-white/10 focus:border-[#1DB954] rounded-full pl-12 pr-10 py-3 text-sm text-white placeholder-[#B3B3B3] outline-none transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#B3B3B3] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setPlayableOnly((v) => !v)
              setOffset(0)
            }}
            className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-xs font-bold border transition-colors shrink-0 ${
              playableOnly
                ? 'bg-[#1DB954] text-black border-[#1DB954]'
                : 'bg-[#181818] text-white border-white/15 hover:bg-[#242424]'
            }`}
          >
            <Filter className="w-4 h-4" />
            <span>Playable Audio Only</span>
          </button>
        </div>

        {/* Genre chips */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleGenreSelect('')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              genre === ''
                ? 'bg-white text-black'
                : 'bg-[#242424] text-[#B3B3B3] hover:text-white'
            }`}
          >
            All Genres
          </button>
          {genres.map((g) => (
            <button
              key={g.genre}
              type="button"
              onClick={() => handleGenreSelect(g.genre)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
                genre === g.genre
                  ? 'bg-[#1DB954] text-black'
                  : 'bg-[#242424] text-[#B3B3B3] hover:text-white'
              }`}
            >
              {g.genre}
            </button>
          ))}
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-[#B3B3B3]">
        <span>
          Showing {results.length.toLocaleString()} of {total.toLocaleString()} matching tracks
        </span>
        {loading && (
          <span className="inline-flex items-center gap-1.5 text-[#1DB954]">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Searching...
          </span>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      )}

      {!loading && results.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#181818] text-center space-y-2">
          <p className="text-base font-semibold text-white">No songs matched your search</p>
          <p className="text-xs text-[#B3B3B3]">
            Try clearing the genre filter or searching a different song title or artist.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {results.map((song) => (
            <SongCard key={song.track_id} song={song} />
          ))}
        </div>
      )}

      {results.length < total && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => setOffset((o) => o + PAGE_SIZE)}
            className="px-6 py-2.5 rounded-full bg-[#242424] hover:bg-[#2E2E2E] text-white text-sm font-semibold border border-white/10 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Loading...' : `Load More (${total - results.length} remaining)`}
          </button>
        </div>
      )}
    </div>
  )
}
