import { Router } from 'express'
import { askClaude, executeActions } from '../services/claude'
import { broadcastNowPlaying, broadcastAgentReply, broadcastQueue } from '../ws'
import { synthesize } from '../services/tts'
import { detectEmotion } from '../services/emotion'
import { storeConversationContext } from '../services/vector'

const router = Router()

router.post('/chat', async (req, res) => {
  const { message } = req.body
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'message is required' })
  }

  try {
    const claudeResult = await askClaude(message)
    const enriched = await executeActions(claudeResult)

    // Broadcast state changes via WebSocket
    if (enriched.song) {
      broadcastNowPlaying(enriched.song, enriched.isPlaying ?? true, enriched.reason)
    }
    if (enriched.isPlaying !== undefined && !enriched.song) {
      broadcastNowPlaying(null, enriched.isPlaying)
    }
    broadcastAgentReply(enriched.reply || '', enriched.reason)

    // Detect emotion from user message
    const emotionResult = detectEmotion(message)

    // Store conversation context in vector DB (non-blocking)
    storeConversationContext(
      message,
      enriched.reply || '',
      enriched.intent || 'unknown',
      enriched.scene || 'unknown'
    ).catch(() => {})

    res.json({ ...enriched, emotion: emotionResult })
  } catch (err: any) {
    console.error('Chat error:', err.message)
    res.status(500).json({ error: 'Agent error', detail: err.message })
  }
})

export default router