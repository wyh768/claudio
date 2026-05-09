import { Router } from 'express'
import { askClaude, executeActions } from '../services/claude'

const router = Router()

router.post('/chat', async (req, res) => {
  const { message } = req.body
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'message is required' })
  }

  try {
    const claudeResult = await askClaude(message)
    const enriched = await executeActions(claudeResult)
    res.json(enriched)
  } catch (err: any) {
    console.error('Chat error:', err.message)
    res.status(500).json({ error: 'Agent error', detail: err.message })
  }
})

export default router