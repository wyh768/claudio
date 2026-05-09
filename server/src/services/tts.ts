import fs from 'fs'
import path from 'path'

const FISH_AUDIO_API_KEY = process.env.FISH_AUDIO_API_KEY || ''
const FISH_AUDIO_API_URL = 'https://api.fish.audio/v1/tts'

interface TTSResult {
  audioUrl: string | null
  error?: string
}

// In-memory cache for generated TTS audio files
const TTS_DIR = path.resolve(process.cwd(), 'data', 'tts')

function ensureTTSDir() {
  if (!fs.existsSync(TTS_DIR)) {
    fs.mkdirSync(TTS_DIR, { recursive: true })
  }
}

export async function synthesize(text: string): Promise<TTSResult> {
  if (!FISH_AUDIO_API_KEY) {
    return { audioUrl: null, error: 'FISH_AUDIO_API_KEY not configured' }
  }

  if (!text || text.trim().length === 0) {
    return { audioUrl: null, error: 'Text is empty' }
  }

  // Limit text length
  const truncated = text.slice(0, 500)

  try {
    const response = await fetch(FISH_AUDIO_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${FISH_AUDIO_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: truncated,
        reference_id: '', // Optional: use custom voice model
        // Default Chinese voice will be used if no reference_id
      }),
    })

    if (!response.ok) {
      const errText = await response.text()
      console.error('Fish Audio API error:', response.status, errText)
      return { audioUrl: null, error: `Fish Audio API error: ${response.status}` }
    }

    // Save audio to file
    ensureTTSDir()
    const filename = `tts-${Date.now()}.mp3`
    const filepath = path.join(TTS_DIR, filename)
    const buffer = Buffer.from(await response.arrayBuffer())
    fs.writeFileSync(filepath, buffer)

    return { audioUrl: `/api/tts/file/${filename}` }
  } catch (err: any) {
    console.error('TTS synthesis error:', err.message)
    return { audioUrl: null, error: err.message }
  }
}

// Serve TTS audio file
export function getTTSFilePath(filename: string): string | null {
  const filepath = path.join(TTS_DIR, filename)
  if (fs.existsSync(filepath)) {
    return filepath
  }
  return null
}

// Clean old TTS files (keep last 50)
export function cleanOldTTSFiles() {
  ensureTTSDir()
  try {
    const files = fs.readdirSync(TTS_DIR)
      .filter(f => f.startsWith('tts-') && f.endsWith('.mp3'))
      .map(f => ({ name: f, time: fs.statSync(path.join(TTS_DIR, f)).mtimeMs }))
      .sort((a, b) => b.time - a.time)

    // Remove files beyond the 50 most recent
    for (let i = 50; i < files.length; i++) {
      fs.unlinkSync(path.join(TTS_DIR, files[i].name))
    }
  } catch {
    // ignore cleanup errors
  }
}
