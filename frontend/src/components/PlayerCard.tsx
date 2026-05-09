import { useRef } from 'react'
import { usePlayerStore } from '../store/playerStore'

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function PlayerCard() {
  const currentSong = usePlayerStore(s => s.currentSong)
  const isPlaying = usePlayerStore(s => s.isPlaying)
  const progress = usePlayerStore(s => s.progress)
  const volume = usePlayerStore(s => s.volume)
  const reason = usePlayerStore(s => s.reason)
  const play = usePlayerStore(s => s.play)
  const pause = usePlayerStore(s => s.pause)
  const next = usePlayerStore(s => s.next)
  const prev = usePlayerStore(s => s.prev)
  const like = usePlayerStore(s => s.like)
  const dislike = usePlayerStore(s => s.dislike)
  const seek = usePlayerStore(s => s.seek)
  const setVolume = usePlayerStore(s => s.setVolume)
  const progressRef = useRef<HTMLDivElement>(null)

  if (!currentSong) return null

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const bar = progressRef.current
    if (!bar) return
    const rect = bar.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    seek(Math.floor(ratio * currentSong.duration))

    // Also seek the audio element
    const audio = document.querySelector('audio') as HTMLAudioElement | null
    if (audio && currentSong.url) {
      audio.currentTime = Math.floor(ratio * currentSong.duration)
    }
  }

  return (
    <div className="dashed-card p-4 bg-zinc-900/60 relative">
      {/* Now Playing Label */}
      <div className="flex items-center gap-2 mb-3">
        <span className="label-tag text-green-400/80">now playing</span>
        {isPlaying && <span className="w-1.5 h-1.5 bg-green-400 rounded-full glow-green" />}
      </div>

      <div className="flex gap-4">
        {/* Album Cover */}
        {currentSong.cover ? (
          <img
            src={currentSong.cover}
            alt={currentSong.name}
            className="w-24 h-24 hand-drawn-sm object-cover shrink-0 border border-zinc-700/30"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none'
              const fallback = (e.target as HTMLImageElement).nextElementSibling
              if (fallback) fallback.classList.remove('hidden')
            }}
          />
        ) : null}
        <div className={`w-24 h-24 hand-drawn-sm border border-dashed border-orange-500/30 bg-zinc-900 flex flex-col items-center justify-center shrink-0 ${currentSong.cover ? 'hidden' : ''}`}>
          <span className="text-2xl text-orange-500/50">♪</span>
          <span className="font-terminal text-xs text-zinc-600 mt-1 text-center leading-tight px-1">
            {currentSong.artist}
          </span>
        </div>

        {/* Song Details */}
        <div className="flex-1 min-w-0">
          <h2 className="text-base font-bold text-white truncate glow-orange leading-tight">
            {currentSong.name}
          </h2>
          <p className="text-sm text-zinc-400 font-terminal truncate">
            {currentSong.artist}
          </p>
          <p className="text-xs text-zinc-500 font-terminal mt-0.5 truncate">
            {currentSong.album}
          </p>

          {/* Progress Bar — clickable to seek */}
          <div className="mt-3">
            <div
              ref={progressRef}
              onClick={handleProgressClick}
              className="h-1.5 bg-zinc-800 rounded-full overflow-hidden cursor-pointer hover:h-2 transition-all"
            >
              <div
                className="progress-bar h-full rounded-full"
                style={{ width: `${(progress / currentSong.duration) * 100}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-zinc-500 font-terminal mt-1">
              <span>{formatTime(progress)}</span>
              <span>{formatTime(currentSong.duration)}</span>
            </div>
          </div>

          {/* Volume Control */}
          <div className="flex items-center gap-2 mt-2">
            <span className="font-terminal text-xs text-zinc-500">
              {volume === 0 ? '🔇' : volume < 50 ? '🔈' : '🔊'}
            </span>
            <input
              type="range"
              min="0"
              max="100"
              value={volume}
              onChange={e => setVolume(Number(e.target.value))}
              className="h-1 bg-zinc-800 rounded-full appearance-none cursor-pointer accent-orange-400"
              style={{ width: '80px' }}
            />
            <span className="font-terminal text-xs text-zinc-500">{volume}%</span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-4 mt-4">
        <button
          onClick={prev}
          className="dashed-card-sm w-10 h-10 flex items-center justify-center text-yellow-400/70 hover:text-yellow-400 font-terminal btn-pulse transition-colors"
          title="上一首"
        >
          ←
        </button>
        <button
          onClick={dislike}
          className="dashed-card-sm w-10 h-10 flex items-center justify-center text-zinc-400 hover:text-red-400 hover:border-red-400/40 font-terminal btn-pulse transition-colors"
          title="不喜欢，跳过"
        >
          ✗
        </button>
        <button
          onClick={isPlaying ? pause : play}
          className="dashed-card w-14 h-14 flex items-center justify-center text-orange-400 hover:text-orange-300 font-terminal text-lg glow-orange btn-pulse transition-colors"
        >
          {isPlaying ? '⏸' : '▶'}
        </button>
        <button
          onClick={next}
          className="dashed-card-sm w-10 h-10 flex items-center justify-center text-green-400 hover:text-green-300 font-terminal btn-pulse transition-colors"
          title="下一首"
        >
          →
        </button>
        <button
          onClick={like}
          className="dashed-card-sm w-10 h-10 flex items-center justify-center text-yellow-400/70 hover:text-yellow-400 font-terminal btn-pulse transition-colors"
          title="喜欢"
        >
          ♡
        </button>
      </div>

      {/* Recommendation Reason */}
      {reason && (
        <div className="mt-3 p-2.5 dashed-card-sm bg-zinc-900/40">
          <span className="label-tag text-orange-400/70">reason</span>
          <p className="text-sm text-zinc-300 mt-1">{reason}</p>
        </div>
      )}
    </div>
  )
}