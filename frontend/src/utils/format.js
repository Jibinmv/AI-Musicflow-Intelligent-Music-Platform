export function formatDuration(ms) {
  if (!ms || Number.isNaN(ms)) return '0:00'
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

export function formatSeconds(sec) {
  if (!sec || Number.isNaN(sec)) return '0:00'
  const totalSeconds = Math.max(0, Math.floor(sec))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

export function formatRelativeTime(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diffSec < 60) return 'Just now'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

const GENRE_PALETTES = {
  pop: ['#ec4899', '#8b5cf6'],
  rap: ['#f59e0b', '#ef4444'],
  edm: ['#06b6d4', '#3b82f6'],
  'r&b': ['#a855f7', '#ec4899'],
  rock: ['#ef4444', '#7c2d12'],
  latin: ['#10b981', '#eab308'],
}

export function getGenreGradient(genre = '') {
  const key = String(genre).toLowerCase()
  const [c1, c2] = GENRE_PALETTES[key] || ['#1DB954', '#14532d']
  return `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)`
}

export function getTrackInitials(title = '', artist = '') {
  const t = String(title).trim().charAt(0).toUpperCase()
  const a = String(artist).trim().charAt(0).toUpperCase()
  return `${t || 'M'}${a || 'F'}`
}

const PITCH_NAMES = ['C', 'C♯/D♭', 'D', 'D♯/E♭', 'E', 'F', 'F♯/G♭', 'G', 'G♯/A♭', 'A', 'A♯/B♭', 'B']

export function formatMusicalKey(keyNum, modeNum) {
  const pitch = PITCH_NAMES[((keyNum ?? 0) % 12 + 12) % 12]
  const mode = modeNum === 1 ? 'Major' : 'Minor'
  return `${pitch} ${mode}`
}
