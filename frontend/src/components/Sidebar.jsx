import React from 'react'
import { AudioWaveform, Clock3, Compass, Disc, Home, Library, Search, Sparkles, X } from 'lucide-react'

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'library', label: 'Your Library', icon: Library },
  { id: 'recent', label: 'Recently Played', icon: Clock3 },
]

export default function Sidebar({
  activePage,
  onNavigate,
  health,
  genres = [],
  onSelectGenre,
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-black flex flex-col border-r border-white/10 transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-4">
          <button
            type="button"
            onClick={() => {
              onNavigate('home')
              onCloseMobile?.()
            }}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="w-9 h-9 rounded-full bg-[#1DB954] flex items-center justify-center text-black shadow-lg group-hover:scale-105 transition-transform">
              <AudioWaveform className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-base font-extrabold tracking-tight text-white">
                AI MusicFlow
              </span>
              <span className="block text-[10px] uppercase tracking-widest text-[#1DB954] font-semibold">
                KNN + K-Means
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-[#B3B3B3] hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="px-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activePage === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id)
                  onCloseMobile?.()
                }}
                className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[#282828] text-white'
                    : 'text-[#B3B3B3] hover:text-white hover:bg-[#181818]'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-[#1DB954]' : ''}`} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="mt-6 px-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B3B3B3] mb-2.5">
            <Compass className="w-3.5 h-3.5 text-[#1DB954]" />
            <span>Explore Genres</span>
          </div>
          <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
            {genres.map((g) => (
              <button
                key={g.genre}
                type="button"
                onClick={() => {
                  onSelectGenre(g.genre)
                  onCloseMobile?.()
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-[#B3B3B3] hover:text-white hover:bg-[#181818] transition-colors"
              >
                <span className="capitalize font-medium">{g.genre}</span>
                <span className="text-[11px] text-white/40">
                  {g.playable_count > 0 ? `${g.playable_count} playable` : `${g.track_count.toLocaleString()}`}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-auto p-4 m-3 rounded-2xl bg-[#181818] border border-white/5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <Sparkles className="w-4 h-4 text-[#1DB954]" />
            <span>Model Engine Status</span>
          </div>
          {health ? (
            <div className="space-y-1 text-[11px] text-[#B3B3B3]">
              <div className="flex justify-between">
                <span>Catalog Tracks</span>
                <span className="text-white font-medium">{health.dataset_rows.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Playable Audio</span>
                <span className="text-[#1DB954] font-semibold">{health.playable_tracks_available}</span>
              </div>
              <div className="flex justify-between">
                <span>KNN Metric</span>
                <span className="text-white capitalize">{health.knn_metric}</span>
              </div>
              <div className="flex justify-between">
                <span>K-Means Clusters</span>
                <span className="text-white">{health.n_clusters}</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[11px] text-[#B3B3B3]">
              <Disc className="w-3.5 h-3.5 animate-spin" />
              <span>Connecting to FastAPI...</span>
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
