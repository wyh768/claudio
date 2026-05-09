import { create } from 'zustand'
import { mockSongs, getMockResponse } from '../mock/data'
import { fetchNowPlaying, play as apiPlay, pause as apiPause, nextSong as apiNext, prevSong as apiPrev, chat as apiChat, feedback as apiFeedback, setVolume as apiSetVolume } from '../api/client'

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

interface PlayerStore {
  currentSong: Song | null
  isPlaying: boolean
  queue: Song[]
  progress: number
  volume: number
  reason: string
  messages: ChatMessage[]
  isThinking: boolean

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
}))