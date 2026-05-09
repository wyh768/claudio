import { Router } from 'express'
import { getState } from '../store/state'
import { addLike, addDislike, addHistory, getPreferences } from '../store/preferences'

const router = Router()

router.post('/feedback', (req, res) => {
  const { songId, feedback, scene } = req.body
  if (!feedback || !['like', 'dislike'].includes(feedback)) {
    return res.status(400).json({ error: 'feedback must be "like" or "dislike"' })
  }

  const state = getState()
  const song = state.currentSong?.id === songId
    ? state.currentSong
    : state.queue.find(s => s.id === songId)

  if (!song) {
    return res.status(404).json({ error: 'song not found in current state' })
  }

  if (feedback === 'like') {
    addLike(song, scene || 'unknown')
  } else {
    addDislike(song, scene || 'unknown')
  }

  addHistory(song, scene || 'unknown', '', feedback)

  const prefs = getPreferences()
  res.json({ ok: true, preferences: prefs })
})

router.get('/preferences', (_req, res) => {
  res.json(getPreferences())
})

export default router
