import { Router } from 'express'
import { getProfile, rebuildProfile } from '../store/profile'

const router = Router()

// GET /api/profile — get music profile
router.get('/profile', (_req, res) => {
  const profile = getProfile()
  res.json(profile)
})

// POST /api/profile/rebuild — force rebuild profile
router.post('/profile/rebuild', (_req, res) => {
  const profile = rebuildProfile()
  res.json(profile)
})

export default router
