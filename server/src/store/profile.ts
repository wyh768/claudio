import fs from 'fs'
import path from 'path'
import { getHistory, getPreferences } from './preferences'

interface ArtistStat {
  name: string
  playCount: number
  likedCount: number
}

interface GenreStat {
  name: string
  count: number
}

interface TimeSlotStat {
  slot: string
  playCount: number
  topArtists: string[]
}

interface MoodStat {
  mood: string
  count: number
}

export interface MusicProfile {
  topArtists: ArtistStat[]
  topGenres: GenreStat[]
  listeningPatterns: TimeSlotStat[]
  moodDistribution: MoodStat[]
  totalPlays: number
  totalLikes: number
  totalDislikes: number
  uniqueArtists: number
  avgDailyPlays: number
  updatedAt: string
}

const DATA_DIR = path.resolve(process.cwd(), 'data')
const PROFILE_FILE = path.join(DATA_DIR, 'profile.json')

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
}

const defaultProfile: MusicProfile = {
  topArtists: [],
  topGenres: [],
  listeningPatterns: [],
  moodDistribution: [],
  totalPlays: 0,
  totalLikes: 0,
  totalDislikes: 0,
  uniqueArtists: 0,
  avgDailyPlays: 0,
  updatedAt: new Date().toISOString(),
}

export function getProfile(): MusicProfile {
  ensureDataDir()
  if (!fs.existsSync(PROFILE_FILE)) {
    writeProfile(defaultProfile)
    return { ...defaultProfile }
  }
  try {
    const raw = JSON.parse(fs.readFileSync(PROFILE_FILE, 'utf-8'))
    return { ...defaultProfile, ...raw }
  } catch {
    return { ...defaultProfile }
  }
}

function writeProfile(profile: MusicProfile) {
  ensureDataDir()
  profile.updatedAt = new Date().toISOString()
  fs.writeFileSync(PROFILE_FILE, JSON.stringify(profile, null, 2), 'utf-8')
}

// Analyze history and preferences to build/update profile
export function rebuildProfile(): MusicProfile {
  // Use direct imports (ESM-compatible)
  const history = getHistory()
  const prefs = getPreferences()

  // Count artist plays
  const artistMap = new Map<string, { plays: number; likes: number }>()
  for (const entry of history) {
    const key = entry.artist
    if (!key) continue
    const current = artistMap.get(key) || { plays: 0, likes: 0 }
    current.plays++
    if (entry.feedback === 'like') current.likes++
    artistMap.set(key, current)
  }

  const topArtists: ArtistStat[] = Array.from(artistMap.entries())
    .map(([name, stat]) => ({ name, playCount: stat.plays, likedCount: stat.likes }))
    .sort((a, b) => b.playCount - a.playCount)
    .slice(0, 20)

  // Genre stats from preferences + history scenes
  const genreMap = new Map<string, number>()
  for (const genre of prefs.favoriteGenres) {
    genreMap.set(genre, (genreMap.get(genre) || 0) + 5) // boost explicit preferences
  }
  for (const entry of history) {
    if (entry.scene && entry.scene !== 'unknown') {
      genreMap.set(entry.scene, (genreMap.get(entry.scene) || 0) + 1)
    }
  }
  const topGenres: GenreStat[] = Array.from(genreMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  // Time slot patterns
  const slotMap = new Map<string, { plays: number; artists: Map<string, number> }>()
  for (const entry of history) {
    const date = new Date(entry.playedAt)
    const hour = date.getHours()
    const slot = getTimeSlot(hour)
    const current = slotMap.get(slot) || { plays: 0, artists: new Map() }
    current.plays++
    if (entry.artist) {
      current.artists.set(entry.artist, (current.artists.get(entry.artist) || 0) + 1)
    }
    slotMap.set(slot, current)
  }

  const listeningPatterns: TimeSlotStat[] = Array.from(slotMap.entries())
    .map(([slot, data]) => ({
      slot,
      playCount: data.plays,
      topArtists: Array.from(data.artists.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name]) => name),
    }))
    .sort((a, b) => b.playCount - a.playCount)

  // Mood distribution
  const moodMap = new Map<string, number>()
  for (const entry of history) {
    if (entry.mood) {
      moodMap.set(entry.mood, (moodMap.get(entry.mood) || 0) + 1)
    }
  }
  const moodDistribution: MoodStat[] = Array.from(moodMap.entries())
    .map(([mood, count]) => ({ mood, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  // Calculate stats
  const totalPlays = history.length
  const totalLikes = prefs.liked.length
  const totalDislikes = prefs.disliked.length
  const uniqueArtists = artistMap.size

  // Avg daily plays
  let avgDailyPlays = 0
  if (history.length >= 2) {
    const first = new Date(history[0].playedAt)
    const last = new Date(history[history.length - 1].playedAt)
    const days = Math.max(1, (last.getTime() - first.getTime()) / (1000 * 60 * 60 * 24))
    avgDailyPlays = Math.round(totalPlays / days * 10) / 10
  }

  const profile: MusicProfile = {
    topArtists,
    topGenres,
    listeningPatterns,
    moodDistribution,
    totalPlays,
    totalLikes,
    totalDislikes,
    uniqueArtists,
    avgDailyPlays,
    updatedAt: new Date().toISOString(),
  }

  writeProfile(profile)
  return profile
}

function getTimeSlot(hour: number): string {
  if (hour >= 6 && hour < 9) return 'morning'
  if (hour >= 9 && hour < 12) return 'forenoon'
  if (hour >= 12 && hour < 14) return 'noon'
  if (hour >= 14 && hour < 18) return 'afternoon'
  if (hour >= 18 && hour < 21) return 'evening'
  return 'night'
}
