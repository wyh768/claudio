import { findPlayableSongs } from './music'
import { getPreferences } from '../store/preferences'
import { getProfile } from '../store/profile'
import { detectEmotion, type Emotion } from './emotion'
import type { Song } from '../store/state'

interface SmartPlaylistStrategy {
  keywords: string[]
  scene?: string
  emotion?: Emotion
  count: number
}

// Generate a smart playlist based on profile, preferences, emotion and scene
export async function createSmartPlaylist(
  options: {
    scene?: string
    emotion?: Emotion
    emotionText?: string
    keyword?: string
    count?: number
  } = {}
): Promise<Song[]> {
  const prefs = getPreferences()
  const profile = getProfile()
  const count = options.count || 15

  // Detect emotion if text provided
  let emotion = options.emotion
  if (!emotion && options.emotionText) {
    const result = detectEmotion(options.emotionText)
    emotion = result.emotion
  }

  // Build search strategies
  const strategies = buildStrategies(prefs, profile, options.scene, emotion, options.keyword)

  const allSongs: Song[] = []
  const seenIds = new Set<string>()
  const dislikedArtists = new Set(prefs.dislikedArtists)

  for (const strategy of strategies) {
    if (allSongs.length >= count) break

    for (const keyword of strategy.keywords) {
      if (allSongs.length >= count) break

      const songs = await findPlayableSongs(keyword, Math.min(strategy.count, count - allSongs.length))

      for (const song of songs) {
        if (seenIds.has(song.id)) continue
        if (dislikedArtists.has(song.artist)) continue
        seenIds.add(song.id)
        allSongs.push(song)
      }
    }
  }

  return allSongs.slice(0, count)
}

function buildStrategies(
  prefs: ReturnType<typeof getPreferences>,
  profile: ReturnType<typeof getProfile>,
  scene?: string,
  emotion?: Emotion,
  customKeyword?: string
): SmartPlaylistStrategy[] {
  const strategies: SmartPlaylistStrategy[] = []

  // Custom keyword takes highest priority
  if (customKeyword) {
    strategies.push({ keywords: [customKeyword], count: 8, scene, emotion })
  }

  // Strategy 1: Favorite artists
  const topArtists = profile.topArtists.slice(0, 3).map(a => a.name)
  if (topArtists.length > 0) {
    strategies.push({
      keywords: topArtists.map(a => `${a} ${scene || '热门'}`),
      scene,
      emotion,
      count: 4,
    })
  }

  // Strategy 2: Genre + scene
  const genres = prefs.favoriteGenres.slice(0, 3)
  if (genres.length > 0) {
    strategies.push({
      keywords: genres.map(g => `${g} ${scene || ''} 音乐`.trim()),
      scene,
      emotion,
      count: 3,
    })
  }

  // Strategy 3: Emotion-based
  if (emotion && emotion !== 'neutral') {
    const emotionKeywords = getEmotionKeywords(emotion)
    strategies.push({
      keywords: emotionKeywords,
      emotion,
      count: 4,
    })
  }

  // Strategy 4: Scene-specific
  if (scene) {
    const sceneKeywords = getSceneKeywords(scene)
    strategies.push({
      keywords: sceneKeywords,
      scene,
      count: 4,
    })
  }

  // Strategy 5: Popular / general fallback
  strategies.push({
    keywords: ['华语流行', '轻音乐 热门'],
    count: 3,
  })

  return strategies
}

function getEmotionKeywords(emotion: Emotion): string[] {
  const map: Record<string, string[]> = {
    happy: ['欢快 流行', '阳光 音乐'],
    sad: ['伤感 抒情', '温暖 安慰'],
    anxious: ['平静 冥想', '减压 轻音乐'],
    calm: ['轻音乐 放松', '民谣 安静'],
    excited: ['节奏 电子', '摇滚 劲爆'],
    tired: ['舒缓 钢琴', '睡前 安静'],
    focused: ['专注 轻音乐', '白噪音 学习'],
    nostalgic: ['经典 怀旧', '老歌 回忆'],
    angry: ['摇滚 发泄', '节奏 痛快'],
    neutral: ['流行 热门'],
  }
  return map[emotion] || ['流行 热门']
}

function getSceneKeywords(scene: string): string[] {
  const map: Record<string, string[]> = {
    morning: ['早晨 轻快', '清晨 阳光'],
    study: ['学习 专注', '纯音乐 集中'],
    work: ['工作 背景', '轻音乐 办公'],
    exercise: ['运动 节奏', '健身 动感'],
    commute: ['通勤 音乐', '路上 歌单'],
    relax: ['放松 舒缓', '休闲 音乐'],
    sleep: ['睡前 安静', '冥想 舒缓'],
    party: ['派对 舞曲', '聚会 热门'],
    focus: ['专注 纯音乐', '深度集中'],
  }
  return map[scene] || [`${scene} 音乐`]
}
