const API_BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })

  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const data = await res.json()
      if (data?.detail) message = data.detail
    } catch {
      // keep status text
    }
    const err = new Error(message)
    err.status = res.status
    throw err
  }

  return res.json()
}

export const api = {
  getHealth: () => request('/health'),

  getSongs: ({ offset = 0, limit = 24, genre = '', cluster = null, playableOnly = false, sort = 'popularity' } = {}) => {
    const params = new URLSearchParams()
    params.set('offset', String(offset))
    params.set('limit', String(limit))
    if (genre) params.set('genre', genre)
    if (cluster !== null && cluster !== undefined && cluster !== '') params.set('cluster', String(cluster))
    if (playableOnly) params.set('playable_only', 'true')
    if (sort) params.set('sort', sort)
    return request(`/songs?${params.toString()}`)
  },

  searchSongs: ({ q = '', genre = '', playableOnly = false, offset = 0, limit = 30 } = {}) => {
    const params = new URLSearchParams()
    params.set('q', q)
    if (genre) params.set('genre', genre)
    if (playableOnly) params.set('playable_only', 'true')
    params.set('offset', String(offset))
    params.set('limit', String(limit))
    return request(`/songs/search?${params.toString()}`)
  },

  getSong: (trackId) => request(`/songs/${encodeURIComponent(trackId)}`),

  getRecommendations: (trackId, { limit = 8, playableOnly = false, exclude = [] } = {}) => {
    const params = new URLSearchParams()
    params.set('limit', String(limit))
    params.set('playable_only', playableOnly ? 'true' : 'false')
    if (exclude && exclude.length > 0) {
      params.set('exclude', exclude.join(','))
    }
    return request(`/recommendations/${encodeURIComponent(trackId)}?${params.toString()}`)
  },

  getGenres: () => request('/genres'),
  getClusters: () => request('/clusters'),

  recordHistory: ({ track_id, track_name, track_artist, status }) =>
    request('/history', {
      method: 'POST',
      body: JSON.stringify({ track_id, track_name, track_artist, status }),
    }),

  getHistory: ({ limit = 50, status = '' } = {}) => {
    const params = new URLSearchParams()
    params.set('limit', String(limit))
    if (status) params.set('status', status)
    return request(`/history?${params.toString()}`)
  },

  clearHistory: () => request('/history', { method: 'DELETE' }),

  getLibrary: () => request('/library'),
  saveToLibrary: (trackId) => request(`/library/${encodeURIComponent(trackId)}`, { method: 'POST' }),
  removeFromLibrary: (trackId) => request(`/library/${encodeURIComponent(trackId)}`, { method: 'DELETE' }),
}
