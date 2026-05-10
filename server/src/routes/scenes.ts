import { Router } from 'express'
import { getScenes, addScene, updateScene, deleteScene } from '../store/scenes'

const router = Router()

// GET /api/scenes — list all scenes
router.get('/scenes', (_req, res) => {
  res.json(getScenes())
})

// POST /api/scenes — add custom scene
router.post('/scenes', (req, res) => {
  const { name, icon, mood, bpmRange, keywords, languages } = req.body
  if (!name) return res.status(400).json({ error: 'name is required' })
  const scene = addScene({ name, icon: icon || '🎵', mood: mood || 'unknown', bpmRange: bpmRange || '', keywords: keywords || [], languages: languages || ['chinese'] })
  res.json(scene)
})

// PUT /api/scenes/:id — update custom scene
router.put('/scenes/:id', (req, res) => {
  const { id } = req.params
  const updated = updateScene(id, req.body)
  if (!updated) return res.status(404).json({ error: 'Scene not found or is preset' })
  res.json(updated)
})

// DELETE /api/scenes/:id — delete custom scene
router.delete('/scenes/:id', (req, res) => {
  const { id } = req.params
  const ok = deleteScene(id)
  if (!ok) return res.status(404).json({ error: 'Scene not found or is preset' })
  res.json({ ok: true })
})

export default router
