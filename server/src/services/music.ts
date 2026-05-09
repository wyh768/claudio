import qqMusic from 'qq-music-api'
import type { Song } from '../store/state'

// Lazy cookie init — env vars may not be available at module load time in ESM
let cookieSet = false
function ensureCookie() {
  if (!cookieSet) {
    const cookie = process.env.QQ_MUSIC_COOKIE || ''
    if (cookie) {
      qqMusic.setCookie(cookie)
      cookieSet = true
    }
  }
}

interface SearchSongItem {
  songmid: string
  songname: string
  singer: { name: string }[]
  albummid: string
  albumname: string
  interval: number
  pay?: { payplay: number }
}

// --- Search songs ---
export async function searchSongs(keyword: string, pageNo = 1): Promise<SearchSongItem[]> {
  ensureCookie()
  try {
    const result = await qqMusic.api('search', { key: keyword, pageSize: 20, pageNo })
    return result?.list || []
  } catch (err: any) {
    console.error('QQ Music search error:', err.message)
    return []
  }
}

// --- Get song play URL ---
export async function getSongUrl(songMid: string): Promise<string | null> {
  ensureCookie()
  try {
    const url = await qqMusic.api('song/url', { id: songMid, type: '128' })
    return typeof url === 'string' ? url.replace(/^http:/, 'https:') : null
  } catch (err: any) {
    console.error('QQ Music song/url error:', err.message)
    return null
  }
}

// --- Get song detail ---
export async function getSongDetail(songMid: string): Promise<any> {
  ensureCookie()
  try {
    return await qqMusic.api('song', { songmid: songMid })
  } catch (err: any) {
    console.error('QQ Music song detail error:', err.message)
    return null
  }
}

// --- Find playable songs and return multiple for queue ---
export async function findPlayableSongs(keyword: string, count = 5): Promise<Song[]> {
  // Specific search: artist + song name (contains spaces or "的")
  const isSpecific = keyword.trim().split(/\s+/).length >= 2 || /的/.test(keyword)
  const pageNo = isSpecific ? 1 : Math.floor(Math.random() * 3) + 1
  const songs = await searchSongs(keyword, pageNo)
  if (songs.length === 0) return []

  const ordered = isSpecific ? songs : shuffle(songs)
  const results: Song[] = []

  for (const item of ordered) {
    if (results.length >= count) break
    const url = await getSongUrl(item.songmid)
    if (!url) continue

    results.push({
      id: `qq-${item.songmid}`,
      name: item.songname || '',
      artist: item.singer?.map(s => s.name).join(' / ') || '',
      album: item.albumname || '',
      cover: `https://y.gtimg.cn/music/photo_new/T002R300x300M000${item.albummid || ''}.jpg`,
      url,
      duration: item.interval || 180,
    })
  }

  return results
}

// Convenience: return first playable song (backward compat)
export async function findPlayableSong(keyword: string): Promise<Song | null> {
  const songs = await findPlayableSongs(keyword, 1)
  return songs[0] || null
}

// --- Get song lyrics ---
export async function getLyrics(songMid: string): Promise<string | null> {
  ensureCookie()
  try {
    const result = await qqMusic.api('lyric', { songmid: songMid })
    if (result && result.lyric) {
      return parseLyric(result.lyric)
    }
    return null
  } catch (err: any) {
    console.error('QQ Music lyric error:', err.message)
    return null
  }
}

// Parse LRC format lyrics into plain text
function parseLyric(lrc: string): string {
  const lines = lrc.split('\n')
  const parsed: { time: number; text: string }[] = []
  for (const line of lines) {
    const match = line.match(/\[(\d{2}):(\d{2})\.(\d{2,3})\](.*)/)
    if (match) {
      const time = parseInt(match[1]) * 60 + parseInt(match[2]) + parseInt(match[3]) / (match[3].length === 3 ? 1000 : 100)
      const text = match[4].trim()
      if (text) parsed.push({ time, text })
    }
  }
  parsed.sort((a, b) => a.time - b.time)
  return parsed.map(l => l.text).join('\n')
}

// --- Find similar songs (by artist + style search) ---
export async function findSimilarSongs(song: Song, count = 5): Promise<Song[]> {
  const keyword = `${song.artist} ${song.name}风格`
  return findPlayableSongs(keyword, count)
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}