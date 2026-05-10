import { Router } from 'express'
import { detectEmotion, getAllEmotions } from '../services/emotion'

const router = Router()

// POST /api/emotion/detect — detect emotion from text
router.post('/emotion/detect', (req, res) => {
  const { text } = req.body
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'text is required' })
  }
  const result = detectEmotion(text)
  res.json(result)
})

// GET /api/emotion/list — list all emotions
router.get('/emotion/list', (_req, res) => {
  res.json(getAllEmotions())
})

export default router
