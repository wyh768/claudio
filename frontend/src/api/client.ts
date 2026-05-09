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