import { useState, useEffect, useRef, Component } from 'react'
import { PlayerCard } from './components/PlayerCard'
import { AgentChat } from './components/AgentChat'
import { WeatherCard } from './components/WeatherCard'
import { PlanTimeline } from './components/PlanTimeline'
import { SettingsPanel } from './components/SettingsPanel'
import { SceneMode } from './components/SceneMode'
import { MusicProfile } from './components/MusicProfile'
import { WeeklyReport } from './components/WeeklyReport'
import { PlaylistView } from './components/PlaylistView'
import { usePlayerStore } from './store/playerStore'
import { detectEmotion } from './api/client'

// Error Boundary to prevent full app crash
interface EBState { hasError: boolean; error: string }
class ErrorBoundary extends Component<{children: React.ReactNode}, EBState> {
  state: EBState = { hasError: false, error: '' }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="dashed-card-sm p-4 bg-red-500/10 text-red-300 m-2">
          <span className="label-tag text-red-400/80">error</span>
          <p className="font-terminal text-xs mt-2">{this.state.error}</p>
          <button onClick={() => this.setState({ hasError: false, error: '' })} className="dashed-card-sm px-3 py-1 text-red-400 font-terminal text-xs mt-2 hover:bg-red-500/10">
            RETRY
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

function App() {
  const [serverStatus, setServerStatus] = useState<string>('checking...')
  const audioRef = useRef<HTMLAudioElement>(null)
  const currentSong = usePlayerStore(s => s.currentSong)
  const isPlaying = usePlayerStore(s => s.isPlaying)
  const reason = usePlayerStore(s => s.reason)
  const volume = usePlayerStore(s => s.volume)
  const activeTab = usePlayerStore(s => s.activeTab)
  const wsConnected = usePlayerStore(s => s.wsConnected)
  const emotion = usePlayerStore(s => s.emotion)
  const activeScene = usePlayerStore(s => s.activeScene)
  const scenes = usePlayerStore(s => s.scenes)

  useEffect(() => {
    usePlayerStore.getState().initFromServer()
    usePlayerStore.getState().initWebSocket()
    usePlayerStore.getState().loadScenes()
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
            {wsConnected ? 'WS' : serverStatus === 'ok' ? 'ONLINE' : 'OFFLINE'}
          </span>
        </div>
      </header>

      {/* Scene + Status Bar */}
      <div className="mx-2 mt-2 dashed-card-sm px-4 py-2 flex items-center gap-4 bg-zinc-900/30 overflow-x-auto">
        <span className="label-tag text-orange-400/80">scene</span>
        <span className="font-terminal text-sm text-zinc-300 glow-yellow">
          {activeScene ? (scenes.find(s => s.id === activeScene)?.icon || '') + ' ' + (scenes.find(s => s.id === activeScene)?.name || sceneLabel) : sceneLabel}
        </span>
        {emotion && emotion.emotion !== 'neutral' && (
          <>
            <span className="text-zinc-600 font-terminal text-xs">◇</span>
            <span className="font-terminal text-xs text-purple-300">
              {emotion.description} {Math.round(emotion.confidence * 100)}%
            </span>
          </>
        )}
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

      {/* Main Content — Tab Panels */}
      <main className="flex-1 overflow-y-auto px-2 py-3 max-w-lg mx-auto w-full space-y-3 safe-bottom">
        {activeTab === 'player' && (
          <ErrorBoundary>
            <WeatherCard />
            <PlayerCard />
            <PlanTimeline />
            <SceneMode />
          </ErrorBoundary>
        )}
        {activeTab === 'chat' && (
          <ErrorBoundary>
            <AgentChat />
          </ErrorBoundary>
        )}
        {activeTab === 'playlist' && (
          <ErrorBoundary>
            <PlaylistView />
          </ErrorBoundary>
        )}
        {activeTab === 'settings' && (
          <ErrorBoundary>
            <MusicProfile />
            <WeeklyReport />
            <SettingsPanel />
          </ErrorBoundary>
        )}
      </main>

      {/* Bottom Tab Bar */}
      <nav className="border-t border-dashed border-zinc-800/30 bg-zinc-950/80 safe-bottom">
        <div className="flex items-center justify-around max-w-lg mx-auto">
          <button
            onClick={() => usePlayerStore.getState().setActiveTab('player')}
            className={`flex-1 py-3 flex flex-col items-center gap-0.5 transition-colors ${
              activeTab === 'player' ? 'text-orange-400 glow-orange' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <span className="font-terminal text-lg">♪</span>
            <span className="font-terminal text-[10px]">RADIO</span>
          </button>
          <button
            onClick={() => usePlayerStore.getState().setActiveTab('chat')}
            className={`flex-1 py-3 flex flex-col items-center gap-0.5 transition-colors ${
              activeTab === 'chat' ? 'text-green-400 glow-green' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <span className="font-terminal text-lg">◉</span>
            <span className="font-terminal text-[10px]">AGENT</span>
          </button>
          <button
            onClick={() => usePlayerStore.getState().setActiveTab('playlist')}
            className={`flex-1 py-3 flex flex-col items-center gap-0.5 transition-colors ${
              activeTab === 'playlist' ? 'text-purple-400' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <span className="font-terminal text-lg">♫</span>
            <span className="font-terminal text-[10px]">PLAYLIST</span>
          </button>
          <button
            onClick={() => usePlayerStore.getState().setActiveTab('settings')}
            className={`flex-1 py-3 flex flex-col items-center gap-0.5 transition-colors ${
              activeTab === 'settings' ? 'text-yellow-400 glow-yellow' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <span className="font-terminal text-lg">⚙</span>
            <span className="font-terminal text-[10px]">PREFS</span>
          </button>
        </div>
      </nav>
    </div>
  )
}

export default App