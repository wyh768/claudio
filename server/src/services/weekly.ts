import fs from 'fs'
import path from 'path'
import { getHistory, getPreferences } from '../store/preferences'
import { getProfile, rebuildProfile } from '../store/profile'

export interface WeeklyReport {
  weekStart: string
  weekEnd: string
  totalPlays: number
  topArtists: { name: string; plays: number }[]
  topGenres: string[]
  moodSummary: { mood: string; count: number }[]
  newDiscoveries: { name: string; artist: string }[]
  highlights: string[]
  recommendations: string[]
  generatedAt: string
}

const DATA_DIR = path.resolve(process.cwd(), 'data')
const WEEKLY_FILE = path.join(DATA_DIR, 'weekly-report.json')

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
}

export function getWeeklyReport(): WeeklyReport | null {
  ensureDataDir()
  if (!fs.existsSync(WEEKLY_FILE)) return null
  try {
    return JSON.parse(fs.readFileSync(WEEKLY_FILE, 'utf-8'))
  } catch {
    return null
  }
}

function writeWeeklyReport(report: WeeklyReport) {
  ensureDataDir()
  fs.writeFileSync(WEEKLY_FILE, JSON.stringify(report, null, 2), 'utf-8')
}

export function generateWeeklyReport(): WeeklyReport {
  // Rebuild profile first
  const profile = rebuildProfile()
  const history = getHistory()
  const prefs = getPreferences()

  const now = new Date()
  const weekEnd = now.toISOString().slice(0, 10)
  const weekStartDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  const weekStart = weekStartDate.toISOString().slice(0, 10)

  // Filter history to this week
  const weekHistory = history.filter(e => {
    const d = new Date(e.playedAt)
    return d >= weekStartDate && d <= now
  })

  // Top artists this week
  const artistPlays = new Map<string, number>()
  for (const entry of weekHistory) {
    if (entry.artist) {
      artistPlays.set(entry.artist, (artistPlays.get(entry.artist) || 0) + 1)
    }
  }
  const topArtists = Array.from(artistPlays.entries())
    .map(([name, plays]) => ({ name, plays }))
    .sort((a, b) => b.plays - a.plays)
    .slice(0, 5)

  // Mood summary
  const moodMap = new Map<string, number>()
  for (const entry of weekHistory) {
    if (entry.mood) {
      moodMap.set(entry.mood, (moodMap.get(entry.mood) || 0) + 1)
    }
  }
  const moodSummary = Array.from(moodMap.entries())
    .map(([mood, count]) => ({ mood, count }))
    .sort((a, b) => b.count - a.count)

  // New discoveries — liked songs from this week
  const newDiscoveries = prefs.liked
    .filter(e => new Date(e.timestamp) >= weekStartDate)
    .slice(-5)
    .map(e => ({ name: e.name, artist: e.artist }))

  // Top genres from profile
  const topGenres = profile.topGenres.slice(0, 5).map(g => g.name)

  // Generate highlights
  const highlights: string[] = []
  if (topArtists.length > 0) {
    highlights.push(`本周最爱歌手：${topArtists[0].name}（播放 ${topArtists[0].plays} 次）`)
  }
  if (weekHistory.length > 0) {
    highlights.push(`本周共播放 ${weekHistory.length} 首歌`)
  }
  if (newDiscoveries.length > 0) {
    highlights.push(`发现 ${newDiscoveries.length} 首新喜欢的歌`)
  }
  if (moodSummary.length > 0) {
    highlights.push(`主要心情：${moodSummary[0].mood}`)
  }

  // Recommendations
  const recommendations: string[] = []
  if (profile.topArtists.length > 3) {
    recommendations.push(`尝试探索 ${profile.topArtists[3]?.name || '新歌手'} 的更多歌曲`)
  }
  recommendations.push('尝试一个新的音乐风格')
  if (profile.listeningPatterns.length > 0) {
    const leastSlot = profile.listeningPatterns[profile.listeningPatterns.length - 1]
    recommendations.push(`${leastSlot.slot} 时段听歌较少，试试安排一些背景音乐`)
  }

  const report: WeeklyReport = {
    weekStart,
    weekEnd,
    totalPlays: weekHistory.length,
    topArtists,
    topGenres,
    moodSummary,
    newDiscoveries,
    highlights,
    recommendations,
    generatedAt: new Date().toISOString(),
  }

  writeWeeklyReport(report)
  return report
}
