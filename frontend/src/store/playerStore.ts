import { create } from 'zustand'
import { mockSongs, getMockResponse } from '../mock/data'
import { fetchNowPlaying, play as apiPlay, pause as apiPause, nextSong as apiNext, prevSong as apiPrev, chat as apiChat, feedback as apiFeedback, setVolume as apiSetVolume, synthesizeTTS as apiTTS, getScenes, createSmartPlaylist as apiSmartPlaylist } from '../api/client'

interface Song {
  id: string
  name: string
  artist: string
  album: string
  cover: string
  url: string
  duration: number
}

interface ChatMessage {
  id: string
  role: 'user' | 'agent'
  content: string
  reason?: string
  timestamp: number
}

interface EmotionState {
  emotion: string
  confidence: number
  moodMapping: string
  description: string
}

interface WeeklyReportData {
  weekStart: string
  weekEnd: string
  totalPlays: number
  topArtists: { name: string; plays: number }[]
  highlights: string[]
}

interface SceneMode {
  id: string
  name: string
  icon: string
  mood: string
  bpmRange: string
  keywords: string[]
  languages: string[]
  isPreset: boolean
}

interface PlayerStore {
  currentSong: Song | null
  isPlaying: boolean
  queue: Song[]
  progress: number
  volume: number
  reason: string
  messages: ChatMessage[]
  isThinking: boolean
  wsConnected: boolean
  activeTab: 'player' | 'chat' | 'playlist' | 'settings'
  emotion: EmotionState | null
  activeScene: string
  scenes: SceneMode[]
  weeklyReport: WeeklyReportData | null

  initFromServer: () => Promise<void>
  play: () => Promise<void>
  pause: () => Promise<void>
  next: () => Promise<void>
  prev: () => Promise<void>
  seek: (seconds: number) => void
  setVolume: (vol: number) => void
  tickProgress: () => void
  sendMessage: (msg: string) => void
  like: () => void
  dislike: () => Promise<void>
  setActiveTab: (tab: 'player' | 'chat' | 'playlist' | 'settings') => void
  initWebSocket: () => void
  playTTS: (text: string) => void
  setActiveScene: (sceneId: string) => void
  loadScenes: () => Promise<void>
  triggerSmartPlaylist: (opts?: { scene?: string; emotion?: string; keyword?: string }) => Promise<void>
}

export const usePlayerStore = create<PlayerStore>((set, get) => ({
  currentSong: mockSongs[0],
  isPlaying: true,
  queue: [...mockSongs],
  progress: 45,
  volume: 80,
  reason: '适合早晨的轻快节奏',
  messages: [
    {
      id: 'init-1',
      role: 'agent',
      content: '早上好！我给你准备了一些适合今天的音乐。',
      reason: '早晨晴天适合明亮节奏',
      timestamp: Date.now() - 60000,
    },
  ],
  isThinking: false,
  wsConnected: false,
  activeTab: 'player',
  emotion: null,
  activeScene: '',
  scenes: [],
  weeklyReport: null,

  initFromServer: async () => {
    try {
      const data = await fetchNowPlaying()
      set({
        currentSong: data.song,
        isPlaying: data.isPlaying ?? true,
        queue: data.queue || [...mockSongs],
        progress: data.progress || 0,
        volume: data.volume ?? 80,
        reason: data.reason || '',
      })
    } catch {
      // Backend offline — keep mock data
    }
  },

  play: async () => {
    try {
      const data = await apiPlay()
      set({
        isPlaying: data.isPlaying,
        currentSong: data.song || get().currentSong,
        progress: data.progress ?? get().progress,
        reason: data.reason || get().reason,
      })
    } catch {
      set({ isPlaying: true })
    }
  },

  pause: async () => {
    try {
      const data = await apiPause()
      set({
        isPlaying: data.isPlaying,
        progress: data.progress ?? get().progress,
      })
    } catch {
      set({ isPlaying: false })
    }
  },

  next: async () => {
    try {
      const data = await apiNext()
      set({
        isPlaying: data.isPlaying,
        currentSong: data.song,
        progress: data.progress ?? 0,
        reason: data.reason || '',
      })
    } catch {
      const { queue, currentSong } = get()
      if (!currentSong || queue.length === 0) return
      const idx = queue.findIndex(s => s.id === currentSong.id)
      const nextIdx = (idx + 1) % queue.length
      set({
        currentSong: queue[nextIdx],
        isPlaying: true,
        progress: 0,
        reason: `切换到下一首`,
      })
    }
  },

  prev: async () => {
    try {
      const data = await apiPrev()
      set({
        isPlaying: data.isPlaying,
        currentSong: data.song,
        progress: data.progress ?? 0,
        reason: data.reason || '',
      })
    } catch {
      const { queue, currentSong } = get()
      if (!currentSong || queue.length === 0) return
      const idx = queue.findIndex(s => s.id === currentSong.id)
      const prevIdx = idx <= 0 ? queue.length - 1 : idx - 1
      set({
        currentSong: queue[prevIdx],
        isPlaying: true,
        progress: 0,
        reason: `切换到上一首`,
      })
    }
  },

  seek: (seconds: number) => {
    set({ progress: seconds })
  },

  setVolume: (vol: number) => {
    set({ volume: Math.max(0, Math.min(100, vol)) })
    apiSetVolume(vol).catch(() => {})
  },

  tickProgress: () => {
    const { isPlaying, currentSong, progress } = get()
    if (!isPlaying || !currentSong) return
    if (currentSong.url) return
    const newProgress = progress + 1
    if (newProgress >= currentSong.duration) {
      get().next()
    } else {
      set({ progress: newProgress })
    }
  },

  sendMessage: (msg: string) => {
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: msg,
      timestamp: Date.now(),
    }
    set(state => ({
      messages: [...state.messages, userMessage],
      isThinking: true,
    }))

    apiChat(msg).then(result => {
      const agentMessage: ChatMessage = {
        id: `agent-${Date.now()}`,
        role: 'agent',
        content: result.reply || '收到',
        reason: result.reason,
        timestamp: Date.now(),
      }
      set(state => ({
        messages: [...state.messages, agentMessage],
        isThinking: false,
        reason: result.reason || state.reason,
        ...(result.emotion ? { emotion: result.emotion } : {}),
        ...(result.song ? {
          currentSong: result.song,
          isPlaying: result.isPlaying ?? true,
          progress: result.progress ?? 0,
        } : {}),
        ...(result.isPlaying !== undefined && !result.song ? {
          isPlaying: result.isPlaying,
        } : {}),
      }))
    }).catch(() => {
      const response = getMockResponse(msg)
      const agentMessage: ChatMessage = {
        id: `agent-${Date.now()}`,
        role: 'agent',
        content: response.reply,
        reason: response.reason,
        timestamp: Date.now(),
      }

      const updates: Partial<PlayerStore> = {
        messages: [...get().messages, agentMessage],
        isThinking: false,
        reason: response.reason,
      }

      if (response.songIndex !== null) {
        updates.currentSong = mockSongs[response.songIndex]
        updates.isPlaying = true
        updates.progress = 0
      }

      set(updates)

      if (msg.includes('换一首') || msg.includes('下一首') || msg.includes('切歌')) {
        get().next()
      }
    })
  },

  like: () => {
    const { currentSong } = get()
    if (!currentSong) return
    set({ reason: `已记录偏好 — 喜欢 ${currentSong.name}` })
    const msg: ChatMessage = {
      id: `agent-${Date.now()}`,
      role: 'agent',
      content: `已记录！以后会多放 ${currentSong.artist} 的类似歌曲。`,
      timestamp: Date.now(),
    }
    set(state => ({ messages: [...state.messages, msg] }))
    apiFeedback(currentSong.id, 'like').catch(() => {})
  },

  dislike: async () => {
    const { currentSong } = get()
    if (!currentSong) return
    set({ reason: `已记录不喜欢 — 减少 ${currentSong.name} 类似风格` })
    apiFeedback(currentSong.id, 'dislike').catch(() => {})
    await get().next()
  },

  setActiveTab: (tab) => {
    set({ activeTab: tab })
  },

  initWebSocket: () => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${protocol}//${window.location.host}/ws`
    let ws: WebSocket | null = null
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null

    const connect = () => {
      try {
        ws = new WebSocket(wsUrl)

        ws.onopen = () => {
          set({ wsConnected: true })
          console.log('[WS] Connected to Claudio server')
        }

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data)
            switch (msg.type) {
              case 'now_playing':
                if (msg.payload.song) {
                  set(state => ({
                    currentSong: msg.payload.song,
                    isPlaying: msg.payload.isPlaying ?? state.isPlaying,
                    ...(msg.payload.reason ? { reason: msg.payload.reason } : {}),
                  }))
                } else if (msg.payload.isPlaying !== undefined) {
                  set({ isPlaying: msg.payload.isPlaying })
                }
                break
              case 'queue_update':
                if (msg.payload.queue) {
                  set({ queue: msg.payload.queue })
                }
                break
              case 'agent_reply':
                // Only add if not already the latest message
                const store = get()
                const lastMsg = store.messages[store.messages.length - 1]
                if (!lastMsg || lastMsg.role !== 'agent' || lastMsg.content !== msg.payload.reply) {
                  const agentMessage: ChatMessage = {
                    id: `ws-agent-${Date.now()}`,
                    role: 'agent',
                    content: msg.payload.reply,
                    reason: msg.payload.reason,
                    timestamp: Date.now(),
                  }
                  set(state => ({ messages: [...state.messages, agentMessage] }))
                }
                break
              case 'schedule_notify':
                const notifyMsg: ChatMessage = {
                  id: `sched-${Date.now()}`,
                  role: 'agent',
                  content: `到了${msg.payload.scene}时段，为你播放适合的音乐：${msg.payload.keyword}`,
                  timestamp: Date.now(),
                }
                set(state => ({ messages: [...state.messages, notifyMsg] }))
                break
              case 'plan_update':
                // Plan updates are handled by PlanTimeline component re-fetching
                break
            }
          } catch {
            // ignore malformed messages
          }
        }

        ws.onclose = () => {
          set({ wsConnected: false })
          // Reconnect after 3 seconds
          reconnectTimer = setTimeout(connect, 3000)
        }

        ws.onerror = () => {
          ws?.close()
        }
      } catch {
        // WebSocket not supported or connection failed
        reconnectTimer = setTimeout(connect, 5000)
      }
    }

    connect()

    // Cleanup on page unload
    window.addEventListener('beforeunload', () => {
      if (reconnectTimer) clearTimeout(reconnectTimer)
      ws?.close()
    })
  },

  playTTS: (text: string) => {
    // First try server-side TTS
    apiTTS(text).then(result => {
      if (result.audioUrl) {
        const audio = new Audio(result.audioUrl)
        audio.play().catch(() => {})
        return
      }
    }).catch(() => {})

    // Fallback: use browser's built-in speech synthesis
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = 'zh-CN'
      utterance.rate = 1.0
      window.speechSynthesis.speak(utterance)
    }
  },

  setActiveScene: (sceneId: string) => {
    set({ activeScene: sceneId })
  },

  loadScenes: async () => {
    try {
      const data = await getScenes()
      set({ scenes: data })
    } catch {
      // ignore
    }
  },

  triggerSmartPlaylist: async (opts = {}) => {
    try {
      const result = await apiSmartPlaylist({
        scene: opts.scene || get().activeScene || undefined,
        emotion: opts.emotion || get().emotion?.emotion || undefined,
        keyword: opts.keyword || undefined,
        autoPlay: true,
      })
      if (result.songs && result.songs.length > 0) {
        set({
          queue: result.songs,
          currentSong: result.song || result.songs[0],
          isPlaying: result.isPlaying ?? true,
          reason: result.reason || '智能歌单推荐',
          progress: 0,
        })
      }
    } catch {
      // ignore
    }
  },
}))