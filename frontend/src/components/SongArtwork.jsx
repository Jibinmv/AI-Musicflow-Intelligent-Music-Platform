import React from 'react'
import { Disc3, Music2 } from 'lucide-react'
import { getGenreGradient, getTrackInitials } from '../utils/format'

export default function SongArtwork({
  song,
  size = 'md',
  isPlaying = false,
  className = '',
}) {
  const sizeClasses = {
    xs: 'w-10 h-10 rounded text-xs',
    sm: 'w-12 h-12 rounded-md text-sm',
    md: 'w-14 h-14 rounded-lg text-base',
    lg: 'w-full aspect-square rounded-xl text-2xl',
  }

  return (
    <div
      style={{ background: getGenreGradient(song?.playlist_genre) }}
      className={`relative flex items-center justify-center shrink-0 overflow-hidden shadow-lg select-none ${
        sizeClasses[size] || sizeClasses.md
      } ${className}`}
    >
      <div className="absolute inset-0 bg-black/25" />
      <div className="relative z-10 flex flex-col items-center justify-center font-bold tracking-tight text-white/95 drop-shadow">
        {size === 'lg' ? (
          <>
            <Disc3 className={`w-10 h-10 mb-1 opacity-90 ${isPlaying ? 'animate-spin' : ''}`} />
            <span className="text-xs uppercase tracking-widest opacity-80">
              {song?.playlist_genre || 'music'}
            </span>
          </>
        ) : size === 'xs' || size === 'sm' ? (
          <Music2 className={`w-5 h-5 ${isPlaying ? 'text-[#1DB954] animate-pulse' : 'text-white/90'}`} />
        ) : (
          <span>{getTrackInitials(song?.track_name, song?.track_artist)}</span>
        )}
      </div>

      {isPlaying && (
        <div className="absolute bottom-1.5 right-1.5 z-10 flex items-end gap-0.5 bg-black/60 px-1.5 py-1 rounded">
          <span className="w-0.5 h-2.5 bg-[#1DB954] animate-pulse" />
          <span className="w-0.5 h-3.5 bg-[#1DB954] animate-pulse" />
          <span className="w-0.5 h-2 bg-[#1DB954] animate-pulse" />
        </div>
      )}
    </div>
  )
}
