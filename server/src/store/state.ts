import fs from 'fs'
import path from 'path'

export interface Song {
  id: string
  name: string
  artist: string
  album: string
  cover: string
  url: string
  duration: number
}

interface State {
  currentSong: Song | null
  isPlaying: boolean
  queue: Song[]
  progress: number
  volume: number
  reason: string
}

const DATA_DIR = path.resolve(process.cwd(), 'data')
const STATE_FILE = path.join(DATA_DIR, 'state.json')

const mockQueue: Song[] = [
  { id: 'mock-1', name: '夜曲', artist: '周杰伦', album: '十一月的萧邦', cover: '', url: '', duration: 245 },
  { id: 'mock-2', name: '晴天', artist: '周杰伦', album: '叶惠美', cover: '', url: '', duration: 269 },
  { id: 'mock-3', name: 'Lofi Study Beats', artist: 'ChilledCow', album: 'Lofi Hip Hop Radio', cover: '', url: '', duration: 180 },
  { id: 'mock-4', name: 'River Flows in You', artist: 'Yiruma', album: 'First Love', cover: '', url: '', duration: 203 },
  { id: 'mock-5', name: '七里香', artist: '周杰伦', album: '七里香', cover: '', url: '', duration: 299 },
]

const defaultState: State = {
  currentSong: mockQueue[0],
  isPlaying: true,
  queue: mockQueue,
  progress: 45,
  volume: 80,
  reason: '适合早晨的轻快节奏',
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
}

function readState(): State {
  ensureDataDir()
  if (!fs.existsSync(STATE_FILE)) {
    writeState(defaultState)
    return { ...defaultState }
  }
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf-8')
    return JSON.parse(raw) as State
  } catch {
    return { ...defaultState }
  }
}

function writeState(state: State) {
  ensureDataDir()
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8')
}

export function getState(): State {
  return readState()
}

export function play(songId?: string): State {
  const state = readState()
  if (songId) {
    const song = state.queue.find(s => s.id === songId)
    if (song) {
      state.currentSong = song
      state.progress = 0
      state.reason = `播放：${song.name} — ${song.artist}`
    }
  }
  state.isPlaying = true
  writeState(state)
  return state
}

export function pause(): State {
  const state = readState()
  state.isPlaying = false
  writeState(state)
  return state
}

export function next(): State {
  const state = readState()
  if (state.currentSong && state.queue.length > 0) {
    const currentIndex = state.queue.findIndex(s => s.id === state.currentSong!.id)
    const nextIndex = (currentIndex + 1) % state.queue.length
    state.currentSong = state.queue[nextIndex]
    state.progress = 0
    state.isPlaying = true
    state.reason = `切换到下一首：${state.queue[nextIndex].name}`
  }
  writeState(state)
  return state
}

export function prev(): State {
  const state = readState()
  if (state.currentSong && state.queue.length > 0) {
    const currentIndex = state.queue.findIndex(s => s.id === state.currentSong!.id)
    const prevIndex = currentIndex <= 0 ? state.queue.length - 1 : currentIndex - 1
    state.currentSong = state.queue[prevIndex]
    state.progress = 0
    state.isPlaying = true
    state.reason = `切换到上一首：${state.queue[prevIndex].name}`
  }
  writeState(state)
  return state
}

export function setVolume(vol: number): State {
  const state = readState()
  state.volume = Math.max(0, Math.min(100, vol))
  writeState(state)
  return state
}

export function addAndPlay(song: Song): State {
  const state = readState()
  if (!state.queue.find(s => s.id === song.id)) {
    state.queue.push(song)
  }
  state.currentSong = song
  state.isPlaying = true
  state.progress = 0
  state.reason = `播放：${song.name} — ${song.artist}`
  writeState(state)
  return state
}

export function setQueue(songs: Song[]): State {
  const state = readState()
  state.queue = songs
  writeState(state)
  return state
}