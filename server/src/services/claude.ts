import Anthropic from '@anthropic-ai/sdk'
import { getState } from '../store/state'
import { play, pause, next, addAndPlay, setQueue } from '../store/state'
import { findPlayableSongs } from './music'
import { addLike, addDislike, getPreferences, addHistory } from '../store/preferences'
import { getWeather, mapWeatherToMood } from './weather'
import { getTodayPlan } from '../store/plan'
import { detectEmotion } from './emotion'
import { createSmartPlaylist } from './playlist'
import { getRelevantHistory, getPreferenceContext } from './vector'

const CLAUDE_API_KEY = process.env.CLAUDE_API_KEY
const CLAUDE_BASE_URL = process.env.CLAUDE_BASE_URL
const CLAUDE_MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-4-20250514'

let client: Anthropic | null = null

if (CLAUDE_API_KEY) {
  try {
    client = new Anthropic({
      apiKey: CLAUDE_API_KEY,
      ...(CLAUDE_BASE_URL ? { baseURL: CLAUDE_BASE_URL } : {}),
    })
    console.log(`Anthropic client initialized (model: ${CLAUDE_MODEL}, base: ${CLAUDE_BASE_URL || 'default'})`)
  } catch {
    console.warn('Failed to initialize Anthropic client, falling back to mock agent')
    client = null
  }
}

const SYSTEM_PROMPT = `你是 Claudio，一个私人音乐 Agent。

你的任务是根据用户的输入、音乐偏好、当前时间、天气、播放历史和当前状态，决定接下来应该播放什么音乐。

你不能只聊天，必须尽可能返回结构化行动建议。

你需要遵守以下原则：
1. 优先考虑用户明确表达的需求。
2. 如果用户没有明确指定歌曲，则根据场景推荐。
3. 如果用户说喜欢当前歌曲，要更新偏好。
4. 如果用户说不喜欢当前歌曲，要减少类似推荐。
5. 如果当前场景是学习，避免推荐过于吵闹或歌词干扰强的歌曲。
6. 如果当前场景是睡前，优先推荐低 BPM、柔和、安静的音乐。
7. 输出必须是 JSON，不要输出多余解释。

输出格式：
{
  "intent": "",
  "scene": "",
  "mood": "",
  "music_query": "",
  "actions": [],
  "reply": "",
  "reason": "",
  "memory_update": {}
}

intent 可选值：play_music, pause, next, query_playing, recommend, generate_playlist, save_preference, remove_preference, emotion_recommend, emotion_detect, time_recommend, schedule_recommend, create_smart_playlist, unknown

scene 可选值：morning, study, work, exercise, commute, relax, sleep, party, focus, deep-focus, workout, meditation, unknown

mood 描述推荐音乐的情绪倾向，如：calm_focus, bright_gentle, energetic, relaxing, warm

music_query 是用于搜索音乐的中文关键词。

actions 是行动列表，每个行动格式：
- { "type": "search_music", "payload": { "keyword": "关键词" } }
- { "type": "play" }
- { "type": "pause" }
- { "type": "next" }
- { "type": "save_preference" }
- { "type": "remove_preference" }
- { "type": "generate_playlist", "payload": { "keyword": "风格关键词", "scene": "场景" } }
- { "type": "smart_playlist", "payload": { "scene": "场景", "emotion": "情绪", "keyword": "关键词" } }
- { "type": "detect_emotion" }

reply 是对用户的中文回复。

reason 是推荐理由。

memory_update 是需要更新的偏好，如 { "favorite_songs": [...], "disliked_songs": [...] }。

请只输出 JSON，不要输出任何其他内容。`

export async function buildContext(message: string): Promise<string> {
  const state = getState()
  const prefs = getPreferences()
  const weatherCtx = await getWeather()
  const plan = getTodayPlan()
  const now = new Date()
  const timeStr = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  const dateStr = now.toLocaleDateString('zh-CN')
  const hour = now.getHours()

  let timePeriod = 'unknown'
  if (hour >= 6 && hour < 9) timePeriod = 'morning'
  else if (hour >= 9 && hour < 12) timePeriod = 'morning_late'
  else if (hour >= 12 && hour < 14) timePeriod = 'noon'
  else if (hour >= 14 && hour < 18) timePeriod = 'afternoon'
  else if (hour >= 18 && hour < 21) timePeriod = 'evening'
  else timePeriod = 'night'

  const prefSummary = prefs.favoriteArtists.length > 0 || prefs.liked.length > 0
    ? `喜欢的歌手：${prefs.favoriteArtists.join('、') || '无'}；喜欢的风格：${prefs.favoriteGenres.join('、') || '无'}；最近喜欢：${prefs.liked.slice(-5).map(e => e.name).join('、') || '无'}；最近不喜欢：${prefs.disliked.slice(-5).map(e => e.name).join('、') || '无'}；语言偏好：${Object.entries(prefs.languagePreference).filter(([,v]) => v).map(([k]) => k).join('、')}`
    : '暂无记录'

  const planSummary = plan.slots.map(s => `${s.time} ${s.scene}（${s.keyword}）`).join('；')

  const emotionCtx = detectEmotion(message)

  // Search vector memory for relevant context
  let memoryCtx = ''
  try {
    const relevantHistory = await getRelevantHistory(message, 3)
    if (relevantHistory.length > 0) {
      memoryCtx = `\n相关历史对话：${relevantHistory.join('；')}`
    }
    const prefContext = await getPreferenceContext(message, 2)
    if (prefContext.length > 0) {
      memoryCtx += `\n偏好记忆：${prefContext.join('；')}`
    }
  } catch { /* vector search is optional */ }

  return `当前时间：${dateStr} ${timeStr}（时段：${timePeriod}）
当前播放：${state.currentSong ? `${state.currentSong.name} — ${state.currentSong.artist}` : '无'}
播放状态：${state.isPlaying ? '播放中' : '暂停'}
推荐理由：${state.reason}
天气：${weatherCtx.summary}
天气情绪倾向：${mapWeatherToMood(weatherCtx.data)}
用户情绪检测：${emotionCtx.description}（${emotionCtx.emotion}，置信度 ${emotionCtx.confidence}）→ 音乐风格 ${emotionCtx.moodMapping}
${memoryCtx}
今日计划：${planSummary}
用户偏好：${prefSummary}

用户输入：${message}`
}

function parseResponse(text: string) {
  // 1. Direct JSON parse
  try {
    return JSON.parse(text)
  } catch { /* continue */ }

  // 2. Extract from markdown code block
  const codeMatch = text.match(/```(?:json)?\s*\n([\s\S]*?)\n```/)
  if (codeMatch) {
    try {
      return JSON.parse(codeMatch[1])
    } catch { /* continue */ }
  }

  // 3. Find any JSON object in the text
  const objMatch = text.match(/\{[\s\S]*\}/)
  if (objMatch) {
    try {
      return JSON.parse(objMatch[0])
    } catch { /* continue */ }
  }

  // 4. Fallback: wrap raw text
  return {
    intent: 'unknown',
    scene: 'unknown',
    mood: '',
    music_query: '',
    actions: [],
    reply: text,
    reason: 'Claude 返回了非结构化内容',
    memory_update: {},
  }
}

export async function askClaude(message: string) {
  // No API key → mock fallback
  if (!client) {
    return mockAskClaude(message)
  }

  const context = await buildContext(message)

  try {
    const response = await client.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: context }],
    })

    const textBlock = response.content.find(b => b.type === 'text')
    const text = textBlock && textBlock.type === 'text' ? textBlock.text : ''
    console.log('Agent response:', text.substring(0, 200))
    return parseResponse(text)
  } catch (err: any) {
    console.error('Claude API error:', err.message)
    return mockAskClaude(message)
  }
}

// Execute actions from Claude's response and return enriched result
export async function executeActions(claudeResult: any) {
  let song: any = null
  let isPlaying: boolean | undefined = undefined
  let progress: number | undefined = undefined
  let reason = claudeResult.reason || ''

  for (const action of claudeResult.actions || []) {
    if (action.type === 'next') {
      const state = next()
      song = state.currentSong
      isPlaying = state.isPlaying
      progress = state.progress
      reason = state.reason
    } else if (action.type === 'pause') {
      const state = pause()
      isPlaying = state.isPlaying
      progress = state.progress
    } else if (action.type === 'search_music') {
      const keyword = action.payload?.keyword || claudeResult.music_query || ''
      const qqSongs = await findPlayableSongs(keyword, 5)
      if (qqSongs.length > 0) {
        setQueue(qqSongs)
        const state = addAndPlay(qqSongs[0])
        song = state.currentSong
        isPlaying = state.isPlaying
        progress = state.progress
        reason = state.reason
      } else {
        const matched = matchMockSong(keyword)
        if (matched) {
          const state = play(matched.id)
          song = state.currentSong
          isPlaying = state.isPlaying
          progress = state.progress
          reason = state.reason
        }
      }
    } else if (action.type === 'play') {
      // play action without search — just resume or play current
      if (!song) {
        const state = play()
        song = state.currentSong
        isPlaying = state.isPlaying
        progress = state.progress
        reason = state.reason
      }
    } else if (action.type === 'save_preference') {
      const state = getState()
      const current = state.currentSong
      if (current) {
        addLike(current, claudeResult.scene || 'unknown')
        addHistory(current, claudeResult.scene || 'unknown', claudeResult.mood || '', 'like')
      }
    } else if (action.type === 'remove_preference') {
      const state = getState()
      const current = state.currentSong
      if (current) {
        addDislike(current, claudeResult.scene || 'unknown')
        addHistory(current, claudeResult.scene || 'unknown', claudeResult.mood || '', 'dislike')
      }
    } else if (action.type === 'smart_playlist') {
      const scene = action.payload?.scene || claudeResult.scene || ''
      const emotion = action.payload?.emotion || ''
      const keyword = action.payload?.keyword || claudeResult.music_query || ''
      try {
        const songs = await createSmartPlaylist({ scene, emotion: emotion || undefined, keyword: keyword || undefined, count: 15 })
        if (songs.length > 0) {
          setQueue(songs)
          const state = addAndPlay(songs[0])
          song = state.currentSong
          isPlaying = state.isPlaying
          progress = state.progress
          reason = state.reason
        }
      } catch (err: any) {
        console.error('Smart playlist action error:', err.message)
      }
    } else if (action.type === 'detect_emotion') {
      // Emotion is already detected in buildContext; this action confirms it to user
      // No additional execution needed — emotion context is already in the response
    } else if (action.type === 'generate_playlist') {
      const keyword = action.payload?.keyword || claudeResult.music_query || ''
      const count = action.payload?.count || 10
      const qqSongs = await findPlayableSongs(keyword, count)
      if (qqSongs.length > 0) {
        setQueue(qqSongs)
        const state = addAndPlay(qqSongs[0])
        song = state.currentSong
        isPlaying = state.isPlaying
        progress = state.progress
        reason = state.reason
      }
    }
  }

  // If intent is play_music but no actions, try music_query
  if (claudeResult.intent === 'play_music' && !(claudeResult.actions?.length)) {
    const keyword = claudeResult.music_query || ''
    const qqSongs = await findPlayableSongs(keyword, 5)
    if (qqSongs.length > 0) {
      setQueue(qqSongs)
      const state = addAndPlay(qqSongs[0])
      song = state.currentSong
      isPlaying = state.isPlaying
      progress = state.progress
      reason = state.reason
    } else {
      const matched = matchMockSong(keyword)
      if (matched) {
        const state = play(matched.id)
        song = state.currentSong
        isPlaying = state.isPlaying
        progress = state.progress
        reason = state.reason
      }
    }
  }

  return {
    ...claudeResult,
    song,
    isPlaying,
    progress,
    reason,
  }
}

function matchMockSong(keyword: string) {
  const state = getState()
  const lower = keyword.toLowerCase()

  // Match by artist
  for (const song of state.queue) {
    if (song.artist.toLowerCase().includes(lower) || lower.includes(song.artist.toLowerCase())) {
      return song
    }
  }

  // Match by song name
  for (const song of state.queue) {
    if (song.name.toLowerCase().includes(lower) || lower.includes(song.name.toLowerCase())) {
      return song
    }
  }

  // Match by mood/genre keywords
  if (lower.includes('lofi') || lower.includes('study') || lower.includes('专注') || lower.includes('学习')) {
    return state.queue.find(s => s.name === 'Lofi Study Beats') || null
  }
  if (lower.includes('安静') || lower.includes('relax') || lower.includes('piano') || lower.includes('钢琴') || lower.includes('舒缓')) {
    return state.queue.find(s => s.name === 'River Flows in You') || null
  }
  if (lower.includes('轻快') || lower.includes('bright') || lower.includes('morning') || lower.includes('早晨')) {
    return state.queue.find(s => s.name === '晴天') || null
  }

  // Default: first song in queue
  return state.queue[0] || null
}

// Mock agent — keyword-based fallback when no API key
function mockAskClaude(message: string) {
  const lower = message.toLowerCase()

  if (lower.includes('学习') || lower.includes('专注') || lower.includes('写作业') || lower.includes('study') || lower.includes('focus')) {
    return {
      intent: 'play_music',
      scene: 'study',
      mood: 'calm_focus',
      music_query: '学习 轻音乐',
      actions: [{ type: 'search_music', payload: { keyword: '学习 轻音乐' } }, { type: 'play' }],
      reply: '好的，我给你放一些适合专注学习的音乐。',
      reason: '你当前的意图是学习，所以我选择了节奏稳定、干扰较少的音乐。',
      memory_update: {},
    }
  }

  if (lower.includes('安静') || lower.includes('累') || lower.includes('放松') || lower.includes('疲惫') || lower.includes('relax') || lower.includes('calm') || lower.includes('quiet')) {
    return {
      intent: 'play_music',
      scene: 'relax',
      mood: 'relaxing',
      music_query: '安静 舒缓 钢琴',
      actions: [{ type: 'search_music', payload: { keyword: '轻音乐 舒缓' } }, { type: 'play' }],
      reply: '放点安静舒缓的歌，帮你放松一下。',
      reason: '检测到疲惫情绪，推荐低 BPM、柔和的钢琴曲。',
      memory_update: {},
    }
  }

  if (lower.includes('换一首') || lower.includes('下一首') || lower.includes('切歌') || lower.includes('next') || lower.includes('skip') || lower.includes('change')) {
    return {
      intent: 'next',
      scene: 'unknown',
      mood: '',
      music_query: '',
      actions: [{ type: 'next' }],
      reply: '好的，切换到下一首。',
      reason: '用户要求切换歌曲。',
      memory_update: {},
    }
  }

  if (lower.includes('不喜欢') || lower.includes('吵') || lower.includes('太闹') || lower.includes('难听') || lower.includes('dislike') || lower.includes('hate') || lower.includes('noisy') || lower.includes('loud')) {
    return {
      intent: 'remove_preference',
      scene: 'unknown',
      mood: '',
      music_query: '',
      actions: [{ type: 'next' }, { type: 'remove_preference' }],
      reply: '明白了，以后减少这种风格的歌曲。',
      reason: '负反馈已记录，将减少类似推荐。',
      memory_update: { disliked_songs: ['current'] },
    }
  }

  if (lower.includes('喜欢') || lower.includes('不错') || lower.includes('好听') || lower.includes('like') || lower.includes('good') || lower.includes('love')) {
    return {
      intent: 'save_preference',
      scene: 'unknown',
      mood: '',
      music_query: '',
      actions: [{ type: 'save_preference' }],
      reply: '已记录你的偏好，以后会多放类似的歌曲。',
      reason: '正反馈已记录，将增加类似风格推荐。',
      memory_update: { favorite_songs: ['current'] },
    }
  }

  if (lower.includes('歌单') || lower.includes('生成歌单') || lower.includes('帮我列') || lower.includes('playlist') || lower.includes('列个歌单')) {
    const keyword = message.replace(/^(帮我|给我|请|生成|列个|列|做)/, '').replace(/歌单/, '').trim() || '流行'
    return {
      intent: 'generate_playlist',
      scene: 'unknown',
      mood: '',
      music_query: keyword,
      actions: [{ type: 'generate_playlist', payload: { keyword, count: 10 } }],
      reply: `好的，让我帮你生成一份「${keyword}」歌单。`,
      reason: '用户要求生成歌单。',
      memory_update: {},
    }
  }

  if (lower.includes('日程') || lower.includes('今天安排') || lower.includes('今天有') || lower.includes('schedule') || lower.includes('考试') || lower.includes('开会')) {
    return {
      intent: 'schedule_recommend',
      scene: 'work',
      mood: 'calm_focus',
      music_query: '专注 工作',
      actions: [{ type: 'search_music', payload: { keyword: '专注 背景音乐' } }, { type: 'play' }],
      reply: '根据你今天的安排，我推荐适合专注的音乐。',
      reason: '检测到日程相关需求，推荐适合当前安排的背景音乐。',
      memory_update: {},
    }
  }

  if (lower.includes('周杰伦') || lower.includes('jay chou') || lower.includes('jay')) {
    return {
      intent: 'play_music',
      scene: 'unknown',
      mood: 'bright_gentle',
      music_query: '周杰伦',
      actions: [{ type: 'search_music', payload: { keyword: '周杰伦' } }, { type: 'play' }],
      reply: '好的，给你放周杰伦的歌。',
      reason: '明确指定歌手，从周杰伦热门歌曲中选择。',
      memory_update: {},
    }
  }

  if (lower.includes('情緒') || lower.includes('心情') || lower.includes('感觉') || lower.includes('怎么样') || lower.includes('emotion') || lower.includes('mood') || lower.includes('how do i feel') || lower.includes('我现在')) {
    const emotionResult = detectEmotion(message)
    return {
      intent: 'emotion_detect',
      scene: 'unknown',
      mood: emotionResult.moodMapping,
      music_query: emotionResult.moodMapping.replace('_', ' '),
      actions: [{ type: 'detect_emotion' }, { type: 'search_music', payload: { keyword: emotionResult.moodMapping.replace('_', ' ') } }, { type: 'play' }],
      reply: `检测到你的情绪是「${emotionResult.description}」，置信度 ${Math.round(emotionResult.confidence * 100)}%。我给你推荐一些适合当前心情的音乐。`,
      reason: `情绪识别：${emotionResult.description}，推荐 ${emotionResult.moodMapping} 风格音乐`,
      memory_update: {},
    }
  }

  if (lower.includes('智能歌单') || lower.includes('个性化歌单') || lower.includes('推荐歌单') || lower.includes('smart playlist') || lower.includes('帮我选') || lower.includes('随便听')) {
    const emotionResult = detectEmotion(message)
    const scene = lower.includes('学习') || lower.includes('专注') ? 'study'
      : lower.includes('运动') || lower.includes('健身') ? 'exercise'
      : lower.includes('睡前') || lower.includes('睡觉') ? 'sleep'
      : ''
    return {
      intent: 'create_smart_playlist',
      scene: scene || 'unknown',
      mood: emotionResult.moodMapping,
      music_query: '',
      actions: [{ type: 'smart_playlist', payload: { scene, emotion: emotionResult.emotion, keyword: '' } }],
      reply: `好的，让我根据你的听歌历史、偏好和当前心情，为你生成一份个性化歌单。`,
      reason: '基于用户画像和情绪生成智能歌单',
      memory_update: {},
    }
  }

  if (lower.includes('暂停') || lower.includes('停') || lower.includes('别放') || lower.includes('pause') || lower.includes('stop')) {
    return {
      intent: 'pause',
      scene: 'unknown',
      mood: '',
      music_query: '',
      actions: [{ type: 'pause' }],
      reply: '好的，已暂停播放。',
      reason: '用户要求暂停。',
      memory_update: {},
    }
  }

  const raw = message.replace(/^(放点|放一?首?|来点|来一?首?|播放|给我放|帮我放|我想听|想听)/, '').trim() || message
  const keyword = raw
    .replace(/的歌$/, '')
    .replace(/(.+)的(.+)/, '$1 $2')
    .trim()
  return {
    intent: 'play_music',
    scene: 'unknown',
    mood: '',
    music_query: keyword,
    actions: [{ type: 'search_music', payload: { keyword } }],
    reply: `收到，让我根据「${keyword}」帮你找一些合适的音乐。`,
    reason: '基于用户输入和当前时间推荐。',
    memory_update: {},
  }
}