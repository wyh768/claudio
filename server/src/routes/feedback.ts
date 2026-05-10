import { Router } from 'express'
import { getState } from '../store/state'
import { addLike, addDislike, addHistory, getPreferences, updatePreferences } from '../store/preferences'
import { rebuildProfile } from '../store/profile'
import { storePreferenceObservation } from '../services/vector'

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

  // Trigger profile rebuild after feedback (async, non-blocking)
  setImmediate(() => {
    try { rebuildProfile() } catch { /* ignore rebuild errors */ }
  })

  // Store preference observation in vector DB (non-blocking)
  storePreferenceObservation(
    `${feedback === 'like' ? '喜欢' : '不喜欢'} ${song.name} — ${song.artist}（场景：${scene || 'unknown'}）`,
    `feedback: ${feedback}, scene: ${scene || 'unknown'}`
  ).catch(() => {})

  const prefs = getPreferences()
  res.json({ ok: true, preferences: prefs })
})

router.get('/preferences', (_req, res) => {
  res.json(getPreferences())
})

// PUT /api/preferences — update preferences
router.put('/preferences', (req, res) => {
  const updates = req.body
  if (!updates || typeof updates !== 'object') {
    return res.status(400).json({ error: 'Request body must be an object' })
  }
  try {
    const updated = updatePreferences(updates)
    res.json(updated)
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update preferences', detail: err.message })
  }
})

export default router
