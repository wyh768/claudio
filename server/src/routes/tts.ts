import { Router } from 'express'
import { synthesize, getTTSFilePath, cleanOldTTSFiles } from '../services/tts'
import path from 'path'

const router = Router()

// POST /api/tts — synthesize text to speech
router.post('/tts', async (req, res) => {
  const { text } = req.body
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'text is required' })
  }

  try {
    const result = await synthesize(text)
    if (result.error) {
      return res.status(503).json({ error: result.error, audioUrl: null })
    }
    // Clean old files in background
    cleanOldTTSFiles()
    res.json({ audioUrl: result.audioUrl })
  } catch (err: any) {
    console.error('TTS route error:', err.message)
    res.status(500).json({ error: 'TTS synthesis failed', detail: err.message })
  }
})

// GET /api/tts/file/:filename — serve generated TTS audio
router.get('/tts/file/:filename', (req, res) => {
  const { filename } = req.params
  // Security: only allow tts-*.mp3 files
  if (!filename.startsWith('tts-') || !filename.endsWith('.mp3')) {
    return res.status(400).json({ error: 'Invalid filename' })
  }

  const filepath = getTTSFilePath(filename)
  if (!filepath) {
    return res.status(404).json({ error: 'Audio file not found' })
  }

  res.sendFile(filepath)
})

export default router
