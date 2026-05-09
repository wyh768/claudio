import { Router } from 'express'
import { getLyrics, findSimilarSongs } from '../services/music'
import { getState } from '../store/state'

const router = Router()

// GET /api/lyrics?songId=qq-xxx — get lyrics for a song
router.get('/lyrics', async (req, res) => {
  const { songId } = req.query
  if (!songId || typeof songId !== 'string') {
    return res.status(400).json({ error: 'songId is required' })
  }
  // Extract songmid from "qq-songmid" format
  const songMid = songId.startsWith('qq-') ? songId.slice(3) : songId
  const lyrics = await getLyrics(songMid)
  if (!lyrics) {
    return res.json({ lyrics: null })
  }
  res.json({ lyrics })
})

// GET /api/similar?songId=qq-xxx — find similar songs
router.get('/similar', async (req, res) => {
  const { songId } = req.query
  if (!songId || typeof songId !== 'string') {
    return res.status(400).json({ error: 'songId is required' })
  }
  const state = getState()
  const song = state.currentSong?.id === songId
    ? state.currentSong
    : state.queue.find(s => s.id === songId)
  if (!song) {
    return res.status(404).json({ error: 'song not found' })
  }
  const similar = await findSimilarSongs(song, 5)
  res.json({ similar })
})

export default router