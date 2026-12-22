import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { api } from '../services/api'

const PlayerContext = createContext(null)

let uidCounter = 1
function nextUid() {
  uidCounter += 1
  return `q-${Date.now()}-${uidCounter}`
}

export function PlayerProvider({ children }) {
  const audioRef = useRef(null)

  const [currentSong, setCurrentSong] = useState(null)
  const [inspectedSong, setInspectedSong] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackStatus, setPlaybackStatus] = useState('idle') // idle | loading | playing | paused | ended | error
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.8)
  const [isMuted, setIsMuted] = useState(false)
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState('off') // off | all | one

  const [queue, setQueue] = useState([])
  const [playedStack, setPlayedStack] = useState([])

  const [recommendations, setRecommendations] = useState([])
  const [playableRecommendations, setPlayableRecommendations] = useState([])
  const [recMessage, setRecMessage] = useState(null)
  const [recLoading, setRecLoading] = useState(false)

  const [history, setHistory] = useState([])
  const [savedTracks, setSavedTracks] = useState([])
  const [savedIds, setSavedIds] = useState(new Set())
  const [toast, setToast] = useState(null)
  const [userInteracted, setUserInteracted] = useState(false)

  // Mutable refs for event handlers so audio listeners never see stale state
  const currentSongRef = useRef(null)
  const queueRef = useRef([])
  const playedStackRef = useRef([])
  const repeatRef = useRef('off')
  const shuffleRef = useRef(false)
  const sessionPlayedRef = useRef(new Set())
  const completedCurrentRef = useRef(false)
  const toastTimerRef = useRef(null)
  const playRequestIdRef = useRef(0)
  const errorSkipTimerRef = useRef(null)

  useEffect(() => {
    currentSongRef.current = currentSong
  }, [currentSong])
  useEffect(() => {
    queueRef.current = queue
  }, [queue])
  useEffect(() => {
    playedStackRef.current = playedStack
  }, [playedStack])
  useEffect(() => {
    repeatRef.current = repeat
  }, [repeat])
  useEffect(() => {
    shuffleRef.current = shuffle
  }, [shuffle])

  const showToast = useCallback((message, type = 'info') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToast({ message, type, id: Date.now() })
    toastTimerRef.current = setTimeout(() => {
      setToast(null)
    }, 4200)
  }, [])

  const refreshHistory = useCallback(async () => {
    try {
      const res = await api.getHistory({ limit: 40 })
      setHistory(res.items || [])
    } catch {
      // ignore initial transient errors
    }
  }, [])

  const refreshLibrary = useCallback(async () => {
    try {
      const res = await api.getLibrary()
      const items = res.items || []
      setSavedTracks(items)
      setSavedIds(new Set(items.map((t) => t.track_id)))
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    refreshHistory()
    refreshLibrary()
  }, [refreshHistory, refreshLibrary])

  const toggleSaveTrack = useCallback(
    async (song) => {
      if (!song?.track_id) return
      const isSaved = savedIds.has(song.track_id)
      try {
        if (isSaved) {
          await api.removeFromLibrary(song.track_id)
          showToast(`Removed "${song.track_name}" from Your Library`)
        } else {
          await api.saveToLibrary(song.track_id)
          showToast(`Saved "${song.track_name}" to Your Library`, 'success')
        }
        await refreshLibrary()
      } catch (err) {
        showToast(err.message || 'Unable to update library', 'error')
      }
    },
    [savedIds, refreshLibrary, showToast]
  )

  const recordHistorySafe = useCallback(
    async (song, status) => {
      if (!song?.track_id) return
      try {
        await api.recordHistory({
          track_id: song.track_id,
          track_name: song.track_name,
          track_artist: song.track_artist,
          status,
        })
        refreshHistory()
      } catch {
        // non-blocking
      }
    },
    [refreshHistory]
  )

  const inspectSong = useCallback(
    async (trackId) => {
      if (!trackId) return
      setRecLoading(true)
      setRecMessage(null)
      try {
        const res = await api.getRecommendations(trackId, { limit: 8, playableOnly: false })
        setInspectedSong(res.source_song)
        setRecommendations(res.recommendations || [])
        const playRes = await api.getRecommendations(trackId, { limit: 6, playableOnly: true })
        setPlayableRecommendations(playRes.recommendations || [])
        setRecMessage(playRes.message || null)
      } catch (err) {
        showToast(err.message || 'Failed to load AI recommendations', 'error')
      } finally {
        setRecLoading(false)
      }
    },
    [showToast]
  )

  const fetchAndPopulateQueue = useCallback(
    async (trackId, { replaceAiQueue = false } = {}) => {
      setRecLoading(true)
      setRecMessage(null)
      try {
        // 1. Fetch all KNN similarities for display
        const allRes = await api.getRecommendations(trackId, { limit: 8, playableOnly: false })
        setInspectedSong(allRes.source_song)
        if (currentSongRef.current?.track_id === trackId) {
          setCurrentSong(allRes.source_song)
        }
        setRecommendations(allRes.recommendations || [])

        // 2. Fetch playable KNN recommendations excluding already played/queued songs
        const existingManualIds = queueRef.current
          .filter((item) => item.source === 'manual')
          .map((item) => item.track_id)
        const existingAllQueueIds = replaceAiQueue
          ? existingManualIds
          : queueRef.current.map((item) => item.track_id)

        const excludeSet = new Set([
          trackId,
          ...Array.from(sessionPlayedRef.current),
          ...existingAllQueueIds,
        ])

        const playRes = await api.getRecommendations(trackId, {
          limit: 6,
          playableOnly: true,
          exclude: Array.from(excludeSet),
        })

        const newPlayable = (playRes.recommendations || []).filter(
          (r) => r.has_audio && r.audio_url
        )
        setPlayableRecommendations(newPlayable)
        setRecMessage(playRes.message || null)

        setQueue((prev) => {
          const base = replaceAiQueue ? prev.filter((item) => item.source === 'manual') : [...prev]
          const existingAiCount = base.filter((item) => item.source === 'ai').length
          const neededAi = Math.max(0, 8 - existingAiCount)
          if (neededAi === 0) {
            queueRef.current = base
            return base
          }
          const baseIds = new Set(base.map((item) => item.track_id))
          const additions = newPlayable
            .filter((rec) => !baseIds.has(rec.track_id) && rec.track_id !== trackId)
            .slice(0, neededAi)
            .map((rec) => ({
              ...rec,
              queueUid: nextUid(),
              source: 'ai',
            }))
          const merged = [...base, ...additions]
          queueRef.current = merged
          return merged
        })
      } catch (err) {
        showToast(err.message || 'Unable to fetch KNN recommendations', 'error')
      } finally {
        setRecLoading(false)
      }
    },
    [showToast]
  )

  const playSongRef = useRef(null)

  const playSong = useCallback(
    async (song, options = {}) => {
      const { fromQueue = false, pushPrevious = true, recordSkip = true } = options
      if (!song) return
      setUserInteracted(true)

      if (!song.has_audio || !song.audio_url) {
        showToast(`Preview unavailable for "${song.track_name}". Showing AI cluster & KNN matches.`, 'warning')
        inspectSong(song.track_id)
        return
      }

      const prev = currentSongRef.current
      if (prev && prev.track_id !== song.track_id) {
        if (recordSkip && !completedCurrentRef.current && !fromQueue) {
          recordHistorySafe(prev, 'skipped')
        }
        if (pushPrevious) {
          setPlayedStack((s) => [...s.slice(-29), prev])
        }
      }

      completedCurrentRef.current = false
      playRequestIdRef.current += 1
      const thisRequestId = playRequestIdRef.current
      if (errorSkipTimerRef.current) {
        clearTimeout(errorSkipTimerRef.current)
        errorSkipTimerRef.current = null
      }

      sessionPlayedRef.current.add(song.track_id)
      // Keep session history bounded to prevent exhausting small local libraries forever
      if (sessionPlayedRef.current.size > 40) {
        const arr = Array.from(sessionPlayedRef.current)
        sessionPlayedRef.current = new Set(arr.slice(-25))
      }

      setCurrentSong(song)
      currentSongRef.current = song
      setCurrentTime(0)
      setDuration(song.duration_ms ? song.duration_ms / 1000 : 0)
      setPlaybackStatus('loading')

      const audio = audioRef.current
      if (audio) {
        audio.src = song.audio_url
        audio.load()
        try {
          await audio.play()
          if (playRequestIdRef.current === thisRequestId) {
            setIsPlaying(true)
            setPlaybackStatus('playing')
          }
        } catch (err) {
          if (playRequestIdRef.current !== thisRequestId || err?.name === 'AbortError') {
            return
          }
          setIsPlaying(false)
          if (err?.name === 'NotAllowedError') {
            setPlaybackStatus('paused')
            showToast('Browser blocked autoplay — press Play to start audio.', 'warning')
          } else {
            setPlaybackStatus('error')
            showToast(`Playback failed for "${song.track_name}".`, 'error')
          }
        }
      }

      recordHistorySafe(song, 'started')
      await fetchAndPopulateQueue(song.track_id, { replaceAiQueue: !fromQueue })
    },
    [fetchAndPopulateQueue, inspectSong, recordHistorySafe, showToast]
  )

  useEffect(() => {
    playSongRef.current = playSong
  }, [playSong])

  const advanceToNext = useCallback(
    async ({ fromAutoplay = false } = {}) => {
      const prev = currentSongRef.current
      const currentQueue = queueRef.current

      if (!fromAutoplay && prev && !completedCurrentRef.current) {
        recordHistorySafe(prev, 'skipped')
      }

      if (currentQueue.length === 0) {
        if (repeatRef.current === 'all' && prev) {
          sessionPlayedRef.current = new Set()
          setPlaybackStatus('loading')
          await fetchAndPopulateQueue(prev.track_id, { replaceAiQueue: true })
          const refilled = queueRef.current
          if (refilled.length > 0) {
            const [first, ...rest] = refilled
            queueRef.current = rest
            setQueue(rest)
            await playSongRef.current(first, { fromQueue: true, recordSkip: false })
            return
          }
        }
        setIsPlaying(false)
        setPlaybackStatus('ended')
        showToast(
          fromAutoplay
            ? 'Playback finished — no more playable tracks in the Up Next queue.'
            : 'Up Next queue is empty.',
          'info'
        )
        return
      }

      const pickIdx = shuffleRef.current
        ? Math.floor(Math.random() * currentQueue.length)
        : 0
      const nextTrack = currentQueue[pickIdx]
      const remaining = currentQueue.filter((_, i) => i !== pickIdx)
      queueRef.current = remaining
      setQueue(remaining)

      await playSongRef.current(nextTrack, {
        fromQueue: true,
        pushPrevious: true,
        recordSkip: false,
      })
    },
    [fetchAndPopulateQueue, recordHistorySafe, showToast]
  )

  const advanceRef = useRef(advanceToNext)
  useEffect(() => {
    advanceRef.current = advanceToNext
  }, [advanceToNext])

  // Initialize single persistent HTML5 Audio element
  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'metadata'
    audio.volume = volume
    audioRef.current = audio

    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration)) {
        setDuration(audio.duration)
      }
    }
    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0)
    }
    const onPlay = () => {
      setIsPlaying(true)
      setPlaybackStatus('playing')
    }
    const onPause = () => {
      if (!audio.ended) {
        setIsPlaying(false)
        setPlaybackStatus((s) => (s === 'loading' || s === 'error' ? s : 'paused'))
      }
    }
    const onEnded = () => {
      completedCurrentRef.current = true
      const finished = currentSongRef.current
      if (finished) {
        recordHistorySafe(finished, 'completed')
      }
      if (repeatRef.current === 'one') {
        audio.currentTime = 0
        audio.play().catch(() => {
          setIsPlaying(false)
          setPlaybackStatus('paused')
        })
        return
      }
      advanceRef.current({ fromAutoplay: true })
    }
    const onError = () => {
      const failed = currentSongRef.current
      const reqIdAtError = playRequestIdRef.current
      setIsPlaying(false)
      setPlaybackStatus('error')
      if (failed) {
        showToast(`Audio unavailable or failed to load for "${failed.track_name}".`, 'error')
      }
      if (queueRef.current.length > 0) {
        if (errorSkipTimerRef.current) clearTimeout(errorSkipTimerRef.current)
        errorSkipTimerRef.current = setTimeout(() => {
          errorSkipTimerRef.current = null
          if (playRequestIdRef.current === reqIdAtError) {
            advanceRef.current({ fromAutoplay: true })
          }
        }, 700)
      }
    }

    audio.addEventListener('loadedmetadata', onLoadedMetadata)
    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('error', onError)

    return () => {
      audio.pause()
      audio.removeEventListener('loadedmetadata', onLoadedMetadata)
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('error', onError)
    }
  }, [recordHistorySafe, showToast])

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume
    }
  }, [volume, isMuted])

  const togglePlayPause = useCallback(async () => {
    setUserInteracted(true)
    const audio = audioRef.current
    const song = currentSongRef.current
    if (!audio || !song) return

    if (!audio.src && song.audio_url) {
      audio.src = song.audio_url
    }
    if (audio.paused) {
      try {
        await audio.play()
        setIsPlaying(true)
        setPlaybackStatus('playing')
      } catch {
        setPlaybackStatus('error')
        showToast('Unable to resume audio playback.', 'error')
      }
    } else {
      audio.pause()
      setIsPlaying(false)
      setPlaybackStatus('paused')
    }
  }, [showToast])

  const seekTo = useCallback((seconds) => {
    const audio = audioRef.current
    if (!audio || !Number.isFinite(seconds)) return
    audio.currentTime = Math.max(0, Math.min(seconds, audio.duration || seconds))
    setCurrentTime(audio.currentTime)
  }, [])

  const previousTrack = useCallback(async () => {
    const audio = audioRef.current
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0
      setCurrentTime(0)
      return
    }
    const stack = playedStackRef.current
    if (stack.length === 0) {
      if (audio) {
        audio.currentTime = 0
        setCurrentTime(0)
      }
      return
    }
    const prevSong = stack[stack.length - 1]
    setPlayedStack((s) => s.slice(0, -1))
    await playSong(prevSong, { fromQueue: true, pushPrevious: false, recordSkip: false })
  }, [playSong])

  const nextTrack = useCallback(() => {
    advanceToNext({ fromAutoplay: false })
  }, [advanceToNext])

  const cycleRepeat = useCallback(() => {
    setRepeat((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'))
  }, [])

  const addToQueue = useCallback(
    (song) => {
      if (!song?.has_audio || !song?.audio_url) {
        showToast(`Cannot queue "${song?.track_name || 'track'}": preview unavailable.`, 'warning')
        return
      }
      if (currentSongRef.current?.track_id === song.track_id) {
        showToast(`"${song.track_name}" is currently playing.`, 'info')
        return
      }
      if (queueRef.current.some((q) => q.track_id === song.track_id)) {
        showToast(`"${song.track_name}" is already in the Up Next queue.`, 'info')
        return
      }
      const entry = {
        ...song,
        queueUid: nextUid(),
        source: 'manual',
      }
      setQueue((prev) => {
        const updated = [...prev, entry]
        queueRef.current = updated
        return updated
      })
      showToast(`Added "${song.track_name}" to Up Next`, 'success')
    },
    [showToast]
  )

  const removeFromQueue = useCallback((queueUid) => {
    setQueue((prev) => {
      const updated = prev.filter((item) => item.queueUid !== queueUid)
      queueRef.current = updated
      return updated
    })
  }, [])

  const reorderQueue = useCallback((fromIndex, toIndex) => {
    setQueue((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return prev
      }
      const copy = [...prev]
      const [moved] = copy.splice(fromIndex, 1)
      copy.splice(toIndex, 0, moved)
      queueRef.current = copy
      return copy
    })
  }, [])

  const playFromQueue = useCallback(
    async (index) => {
      const target = queueRef.current[index]
      if (!target) return
      const remaining = queueRef.current.filter((_, idx) => idx !== index)
      queueRef.current = remaining
      setQueue(remaining)
      await playSong(target, { fromQueue: true, pushPrevious: true, recordSkip: true })
    },
    [playSong]
  )

  const clearQueue = useCallback(() => {
    queueRef.current = []
    setQueue([])
    showToast('Cleared Up Next queue')
  }, [showToast])

  const value = {
    currentSong,
    inspectedSong,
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
    playedStack,
    recommendations,
    playableRecommendations,
    recMessage,
    recLoading,
    history,
    savedTracks,
    savedIds,
    toast,
    userInteracted,
    playSong,
    inspectSong,
    togglePlayPause,
    seekTo,
    previousTrack,
    nextTrack,
    addToQueue,
    removeFromQueue,
    reorderQueue,
    playFromQueue,
    clearQueue,
    toggleSaveTrack,
    refreshHistory,
    refreshLibrary,
    showToast,
  }

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
}

export function usePlayer() {
  const ctx = useContext(PlayerContext)
  if (!ctx) throw new Error('usePlayer must be used within PlayerProvider')
  return ctx
}
