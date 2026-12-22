import React, { useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, Info, ListMusic, Menu } from 'lucide-react'
import PlayerBar from './components/PlayerBar'
import QueuePanel from './components/QueuePanel'
import Sidebar from './components/Sidebar'
import { PlayerProvider, usePlayer } from './context/PlayerContext'
import HomePage from './pages/HomePage'
import LibraryPage from './pages/LibraryPage'
import RecentlyPlayedPage from './pages/RecentlyPlayedPage'
import SearchPage from './pages/SearchPage'
import { api } from './services/api'

function ToastBanner() {
  const { toast } = usePlayer()
  if (!toast) return null

  const styles = {
    success: 'bg-[#1DB954] text-black border-[#1ED760]',
    warning: 'bg-amber-400 text-black border-amber-300',
    error: 'bg-red-500 text-white border-red-400',
    info: 'bg-[#282828] text-white border-white/15',
  }
  const Icon =
    toast.type === 'success'
      ? CheckCircle2
      : toast.type === 'error' || toast.type === 'warning'
      ? AlertCircle
      : Info

  return (
    <div
      className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl border shadow-2xl text-xs font-semibold max-w-sm ${
        styles[toast.type] || styles.info
      }`}
    >
      <Icon className="w-4 h-4 shrink-0" />
      <span>{toast.message}</span>
    </div>
  )
}

function AppShell() {
  const [activePage, setActivePage] = useState('home')
  const [selectedGenre, setSelectedGenre] = useState('')
  const [health, setHealth] = useState(null)
  const [genres, setGenres] = useState([])
  const [backendError, setBackendError] = useState(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [rightPanelOpen, setRightPanelOpen] = useState(true)

  useEffect(() => {
    Promise.all([api.getHealth(), api.getGenres()])
      .then(([h, g]) => {
        setHealth(h)
        setGenres(g || [])
        setBackendError(null)
      })
      .catch((err) => {
        setBackendError(
          err.message || 'Unable to reach AI MusicFlow FastAPI backend at /api/health'
        )
      })
  }, [])

  const handleSelectGenre = (genre) => {
    setSelectedGenre(genre)
    setActivePage('search')
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-[#121212] text-white overflow-hidden">
      <ToastBanner />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <Sidebar
          activePage={activePage}
          onNavigate={setActivePage}
          health={health}
          genres={genres}
          onSelectGenre={handleSelectGenre}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        {/* Main Scrollable Content */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-gradient-to-b from-[#1E1E1E] via-[#121212] to-[#121212]">
          {/* Top Mobile/Context Bar */}
          <header className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-white/5 bg-black/20 backdrop-blur-md shrink-0">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg bg-[#181818] text-white hover:bg-[#242424]"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="text-sm font-bold capitalize text-white/90">
                {activePage === 'recent'
                  ? 'Recently Played'
                  : activePage === 'library'
                  ? 'Your Library'
                  : activePage}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setRightPanelOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#181818] hover:bg-[#242424] border border-white/10 text-xs font-semibold text-[#B3B3B3] hover:text-white transition-colors"
            >
              <ListMusic className="w-3.5 h-3.5 text-[#1DB954]" />
              <span>{rightPanelOpen ? 'Hide Queue & AI' : 'Show Queue & AI'}</span>
            </button>
          </header>

          {backendError && (
            <div className="mx-4 sm:mx-6 mt-4 p-3.5 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{backendError}</span>
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-4 sm:px-6 pt-5">
            {activePage === 'home' && (
              <HomePage onNavigate={setActivePage} onSelectGenre={handleSelectGenre} />
            )}
            {activePage === 'search' && (
              <SearchPage initialGenre={selectedGenre} onGenreChange={setSelectedGenre} />
            )}
            {activePage === 'library' && <LibraryPage />}
            {activePage === 'recent' && <RecentlyPlayedPage />}
          </div>
        </main>

        <QueuePanel isOpen={rightPanelOpen} onClose={() => setRightPanelOpen(false)} />
      </div>

      <PlayerBar
        onToggleRightPanel={() => setRightPanelOpen((v) => !v)}
        rightPanelOpen={rightPanelOpen}
      />
    </div>
  )
}

export default function App() {
  return (
    <PlayerProvider>
      <AppShell />
    </PlayerProvider>
  )
}
