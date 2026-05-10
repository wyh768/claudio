const BASE = '/api'

export async function fetchNowPlaying() {
  const res = await fetch(`${BASE}/now`)
  if (!res.ok) throw new Error(`fetchNowPlaying: ${res.status}`)
  return res.json()
}

export async function play(songId?: string) {
  const res = await fetch(`${BASE}/play`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(songId ? { songId } : {}),
  })
  if (!res.ok) throw new Error(`play: ${res.status}`)
  return res.json()
}

export async function pause() {
  const res = await fetch(`${BASE}/pause`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })
  if (!res.ok) throw new Error(`pause: ${res.status}`)
  return res.json()
}

export async function nextSong() {
  const res = await fetch(`${BASE}/next`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })
  if (!res.ok) throw new Error(`nextSong: ${res.status}`)
  return res.json()
}

export async function prevSong() {
  const res = await fetch(`${BASE}/prev`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })
  if (!res.ok) throw new Error(`prevSong: ${res.status}`)
  return res.json()
}

export async function setVolume(volume: number) {
  const res = await fetch(`${BASE}/volume`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ volume }),
  })
  if (!res.ok) throw new Error(`setVolume: ${res.status}`)
  return res.json()
}

export async function chat(message: string) {
  const res = await fetch(`${BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  })
  if (!res.ok) throw new Error(`chat: ${res.status}`)
  return res.json()
}

export async function feedback(songId: string, type: 'like' | 'dislike', scene?: string) {
  const res = await fetch(`${BASE}/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ songId, feedback: type, scene }),
  })
  if (!res.ok) throw new Error(`feedback: ${res.status}`)
  return res.json()
}

export async function getWeather() {
  const res = await fetch(`${BASE}/weather`)
  if (!res.ok) throw new Error(`weather: ${res.status}`)
  return res.json()
}

export async function getTodayPlan() {
  const res = await fetch(`${BASE}/plan/today`)
  if (!res.ok) throw new Error(`plan/today: ${res.status}`)
  return res.json()
}

export async function generatePlan() {
  const res = await fetch(`${BASE}/plan/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })
  if (!res.ok) throw new Error(`plan/generate: ${res.status}`)
  return res.json()
}

export async function getLyrics(songId: string) {
  const res = await fetch(`${BASE}/lyrics?songId=${encodeURIComponent(songId)}`)
  if (!res.ok) throw new Error(`lyrics: ${res.status}`)
  return res.json()
}

export async function getSimilarSongs(songId: string) {
  const res = await fetch(`${BASE}/similar?songId=${encodeURIComponent(songId)}`)
  if (!res.ok) throw new Error(`similar: ${res.status}`)
  return res.json()
}

export async function synthesizeTTS(text: string) {
  const res = await fetch(`${BASE}/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })
  if (!res.ok) throw new Error(`tts: ${res.status}`)
  return res.json()
}

export async function getPreferences() {
  const res = await fetch(`${BASE}/preferences`)
  if (!res.ok) throw new Error(`preferences: ${res.status}`)
  return res.json()
}

export async function updatePreferences(updates: Record<string, any>) {
  const res = await fetch(`${BASE}/preferences`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  })
  if (!res.ok) throw new Error(`preferences PUT: ${res.status}`)
  return res.json()
}

// ---- Phase 3 APIs ----

// Emotion detection
export async function detectEmotion(text: string) {
  const res = await fetch(`${BASE}/emotion/detect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })
  if (!res.ok) throw new Error(`emotion/detect: ${res.status}`)
  return res.json()
}

export async function getEmotionList() {
  const res = await fetch(`${BASE}/emotion/list`)
  if (!res.ok) throw new Error(`emotion/list: ${res.status}`)
  return res.json()
}

// Music profile
export async function getProfile() {
  const res = await fetch(`${BASE}/profile`)
  if (!res.ok) throw new Error(`profile: ${res.status}`)
  return res.json()
}

export async function rebuildProfile() {
  const res = await fetch(`${BASE}/profile/rebuild`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })
  if (!res.ok) throw new Error(`profile/rebuild: ${res.status}`)
  return res.json()
}

// Weekly report
export async function getWeeklyReport() {
  const res = await fetch(`${BASE}/weekly`)
  if (!res.ok) throw new Error(`weekly: ${res.status}`)
  return res.json()
}

export async function generateWeeklyReport() {
  const res = await fetch(`${BASE}/weekly/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })
  if (!res.ok) throw new Error(`weekly/generate: ${res.status}`)
  return res.json()
}

// Smart playlist
export async function createSmartPlaylist(options: {
  scene?: string
  emotion?: string
  emotionText?: string
  keyword?: string
  count?: number
  autoPlay?: boolean
}) {
  const res = await fetch(`${BASE}/playlist/smart`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(options),
  })
  if (!res.ok) throw new Error(`playlist/smart: ${res.status}`)
  return res.json()
}

// Scenes
export async function getScenes() {
  const res = await fetch(`${BASE}/scenes`)
  if (!res.ok) throw new Error(`scenes: ${res.status}`)
  return res.json()
}

export async function addScene(scene: { name: string; icon?: string; mood?: string; bpmRange?: string; keywords?: string[]; languages?: string[] }) {
  const res = await fetch(`${BASE}/scenes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(scene),
  })
  if (!res.ok) throw new Error(`scenes POST: ${res.status}`)
  return res.json()
}

export async function updateScene(id: string, updates: Record<string, any>) {
  const res = await fetch(`${BASE}/scenes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  })
  if (!res.ok) throw new Error(`scenes PUT: ${res.status}`)
  return res.json()
}

export async function deleteScene(id: string) {
  const res = await fetch(`${BASE}/scenes/${id}`, {
    method: 'DELETE',
  })
  if (!res.ok) throw new Error(`scenes DELETE: ${res.status}`)
  return res.json()
}