import fs from 'fs'
import path from 'path'
import type { Song } from './state'

interface PreferenceEntry {
  songId: string
  name: string
  artist: string
  scene: string
  timestamp: string
}

interface Preferences {
  liked: PreferenceEntry[]
  disliked: PreferenceEntry[]
  favoriteArtists: string[]
  dislikedArtists: string[]
  favoriteGenres: string[]
  dislikedGenres: string[]
  preferredBPM: Record<string, string>
  scenePreferences: Record<string, string[]>
  languagePreference: Record<string, boolean>
}

interface HistoryEntry {
  songId: string
  name: string
  artist: string
  album: string
  scene: string
  mood: string
  feedback: 'like' | 'dislike' | null
  playedAt: string
}

const DATA_DIR = path.resolve(process.cwd(), 'data')
const PREFS_FILE = path.join(DATA_DIR, 'preferences.json')
const HISTORY_FILE = path.join(DATA_DIR, 'history.json')

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
}

const defaultPrefs: Preferences = {
  liked: [],
  disliked: [],
  favoriteArtists: [],
  dislikedArtists: [],
  favoriteGenres: [],
  dislikedGenres: [],
  preferredBPM: { morning: '', study: '', night: '' },
  scenePreferences: { study: [], sleep: [], exercise: [], commute: [], relax: [] },
  languagePreference: { chinese: true, english: true, japanese: false, korean: false },
}

export function getPreferences(): Preferences {
  ensureDataDir()
  if (!fs.existsSync(PREFS_FILE)) {
    writePreferences(defaultPrefs)
    return { ...defaultPrefs }
  }
  try {
    const raw = JSON.parse(fs.readFileSync(PREFS_FILE, 'utf-8'))
    // Merge with defaults so missing fields get default values
    return {
      ...defaultPrefs,
      ...raw,
      preferredBPM: { ...defaultPrefs.preferredBPM, ...(raw.preferredBPM || {}) },
      scenePreferences: { ...defaultPrefs.scenePreferences, ...(raw.scenePreferences || {}) },
      languagePreference: { ...defaultPrefs.languagePreference, ...(raw.languagePreference || {}) },
    }
  } catch {
    return { ...defaultPrefs }
  }
}

function writePreferences(prefs: Preferences) {
  ensureDataDir()
  fs.writeFileSync(PREFS_FILE, JSON.stringify(prefs, null, 2), 'utf-8')
}

export function addLike(song: Song, scene = 'unknown') {
  const prefs = getPreferences()
  if (prefs.liked.find(e => e.songId === song.id)) return prefs

  prefs.liked.push({
    songId: song.id,
    name: song.name,
    artist: song.artist,
    scene,
    timestamp: new Date().toISOString(),
  })

  if (song.artist && !prefs.favoriteArtists.includes(song.artist)) {
    prefs.favoriteArtists.push(song.artist)
  }

  // Remove from disliked if present
  prefs.disliked = prefs.disliked.filter(e => e.songId !== song.id)

  writePreferences(prefs)
  return prefs
}

export function addDislike(song: Song, scene = 'unknown') {
  const prefs = getPreferences()
  if (prefs.disliked.find(e => e.songId === song.id)) return prefs

  prefs.disliked.push({
    songId: song.id,
    name: song.name,
    artist: song.artist,
    scene,
    timestamp: new Date().toISOString(),
  })

  // Remove from liked if present
  prefs.liked = prefs.liked.filter(e => e.songId !== song.id)
  prefs.favoriteArtists = prefs.favoriteArtists.filter(a => a !== song.artist)

  writePreferences(prefs)
  return prefs
}

export function getHistory(): HistoryEntry[] {
  ensureDataDir()
  if (!fs.existsSync(HISTORY_FILE)) {
    fs.writeFileSync(HISTORY_FILE, '[]', 'utf-8')
    return []
  }
  try {
    return JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'))
  } catch {
    return []
  }
}

export function addHistory(song: Song, scene = 'unknown', mood = '', feedback: 'like' | 'dislike' | null = null) {
  const history = getHistory()
  history.push({
    songId: song.id,
    name: song.name,
    artist: song.artist,
    album: song.album,
    scene,
    mood,
    feedback,
    playedAt: new Date().toISOString(),
  })
  // Keep last 200 entries
  const trimmed = history.slice(-200)
  ensureDataDir()
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(trimmed, null, 2), 'utf-8')
  return trimmed
}

export function updatePreferences(updates: Partial<Preferences>): Preferences {
  const prefs = getPreferences()

  // Only update allowed fields
  if (updates.favoriteArtists && Array.isArray(updates.favoriteArtists)) {
    prefs.favoriteArtists = updates.favoriteArtists
  }
  if (updates.dislikedArtists && Array.isArray(updates.dislikedArtists)) {
    prefs.dislikedArtists = updates.dislikedArtists
  }
  if (updates.favoriteGenres && Array.isArray(updates.favoriteGenres)) {
    prefs.favoriteGenres = updates.favoriteGenres
  }
  if (updates.dislikedGenres && Array.isArray(updates.dislikedGenres)) {
    prefs.dislikedGenres = updates.dislikedGenres
  }
  if (updates.preferredBPM && typeof updates.preferredBPM === 'object') {
    prefs.preferredBPM = { ...prefs.preferredBPM, ...updates.preferredBPM }
  }
  if (updates.scenePreferences && typeof updates.scenePreferences === 'object') {
    prefs.scenePreferences = { ...prefs.scenePreferences, ...updates.scenePreferences }
  }
  if (updates.languagePreference && typeof updates.languagePreference === 'object') {
    prefs.languagePreference = { ...prefs.languagePreference, ...updates.languagePreference }
  }

  writePreferences(prefs)
  return prefs
}
