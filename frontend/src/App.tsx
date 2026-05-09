import { useState, useEffect, useRef } from 'react'
import { PlayerCard } from './components/PlayerCard'
import { AgentChat } from './components/AgentChat'
import { WeatherCard } from './components/WeatherCard'
import { PlanTimeline } from './components/PlanTimeline'
import { usePlayerStore } from './store/playerStore'

function App() {
  const [serverStatus, setServerStatus] = useState<string>('checking...')
  const audioRef = useRef<HTMLAudioElement>(null)
  const currentSong = usePlayerStore(s => s.currentSong)
  const isPlaying = usePlayerStore(s => s.isPlaying)
  const reason = usePlayerStore(s => s.reason)
  const volume = usePlayerStore(s => s.volume)

  useEffect(() => {
    usePlayerStore.getState().initFromServer()
  }, [])

  useEffect(() => {
    fetch('/api/health')
      .then(res => res.json())
      .then(data => setServerStatus(data.status))
      .catch(() => setServerStatus('offline'))
  }, [])

  // Tick progress only for mock songs
  useEffect(() => {
    const interval = setInterval(() => {
      usePlayerStore.getState().tickProgress()
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  // Set audio source when song changes
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !currentSong?.url) return
    audio.src = currentSong.url
    audio.currentTime = 0
    if (isPlaying) {
      audio.play().catch(() => {})
    }
  }, [currentSong?.id, currentSong?.url])

  // Sync play/pause
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !currentSong?.url) return
    if (isPlaying) {
      audio.play().catch(() => {})
    } else {
      audio.pause()
    }
  }, [isPlaying])

  // Track audio progress
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const onTimeUpdate = () => {
      if (audio.duration > 0) {
        usePlayerStore.setState({ progress: Math.floor(audio.currentTime) })
      }
    }
    const onEnded = () => {
      usePlayerStore.getState().next()
    }
    const onError = () => {
      console.error('Audio playback error')
    }

    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('error', onError)

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('error', onError)
    }
  }, [])

  // Sync volume with audio element
  useEffect(() => {
    const audio = audioRef.current
    if (audio) {
      audio.volume = volume / 100
    }
  }, [volume])

  const now = new Date()
  const hour = now.getHours()
  let sceneLabel = 'unknown'
  if (hour >= 6 && hour < 9) sceneLabel = 'morning'
  else if (hour >= 9 && hour < 12) sceneLabel = 'study'
  else if (hour >= 12 && hour < 14) sceneLabel = 'noon'
  else if (hour >= 14 && hour < 18) sceneLabel = 'work'
  else if (hour >= 18 && hour < 21) sceneLabel = 'relax'
  else sceneLabel = 'sleep'

  return (
    <div className="min-h-[100dvh] bg-black text-white flex flex-col crt-vignette">
      {/* CRT scanlines */}
      <div className="scanlines" />

      {/* Hidden audio */}
      <audio ref={audioRef} preload="auto" />

      {/* Header — Radio Console Top Bar */}
      <header className="dashed-card-sm px-4 py-2.5 mx-2 mt-2 flex items-center justify-between bg-zinc-900/50">
        <div className="flex items-center gap-3">
          <h1 className="font-terminal text-xl font-bold tracking-wide">
            <span className="text-orange-400 glow-orange">C</span>
            <span className="text-zinc-200">laudio</span>
          </h1>
          <span className="label-tag">personal radio</span>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${serverStatus === 'ok' ? 'bg-green-400 glow-green' : 'bg-red-400'}`} />
          <span className="font-terminal text-xs text-zinc-500">
            {serverStatus === 'ok' ? 'ONLINE' : 'OFFLINE'}
          </span>
        </div>
      </header>

      {/* Scene + Status Bar */}
      <div className="mx-2 mt-2 dashed-card-sm px-4 py-2 flex items-center gap-4 bg-zinc-900/30">
        <span className="label-tag text-orange-400/80">scene</span>
        <span className="font-terminal text-sm text-zinc-300 glow-yellow">{sceneLabel}</span>
        <span className="text-zinc-600 font-terminal text-xs">◇</span>
        <span className="font-terminal text-xs text-zinc-400">
          {now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
        </span>
        {reason && (
          <>
            <span className="text-zinc-600 font-terminal text-xs">◇</span>
            <span className="font-terminal text-xs text-zinc-500 truncate max-w-[140px]">{reason}</span>
          </>
        )}
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-2 py-3 max-w-lg mx-auto w-full space-y-3 safe-bottom">
        <WeatherCard />
        <PlayerCard />
        <PlanTimeline />
        <AgentChat />
      </main>

      {/* Footer */}
      <footer className="px-4 py-2 text-center border-t border-dashed border-zinc-800/30">
        <p className="font-terminal text-xs text-zinc-600">CLAUDIO v0.2 // retro terminal radio</p>
      </footer>
    </div>
  )
}

export default App