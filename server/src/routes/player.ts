import { Router } from 'express'
import { getState, play, pause, next, prev, setVolume } from '../store/state'
import { broadcastNowPlaying, broadcastQueue } from '../ws'

const router = Router()

// GET /api/now — current player state
router.get('/now', (_req, res) => {
  const state = getState()
  res.json({
    isPlaying: state.isPlaying,
    song: state.currentSong,
    progress: state.progress,
    volume: state.volume,
    reason: state.reason,
    queue: state.queue,
  })
})

// POST /api/play — start/resume playing, optionally switch to a specific song
router.post('/play', (req, res) => {
  const { songId } = req.body || {}
  const state = play(songId)
  broadcastNowPlaying(state.currentSong, state.isPlaying, state.reason)
  res.json({
    isPlaying: state.isPlaying,
    song: state.currentSong,
    progress: state.progress,
    reason: state.reason,
  })
})

// POST /api/pause — pause current song
router.post('/pause', (_req, res) => {
  const state = pause()
  broadcastNowPlaying(state.currentSong, state.isPlaying)
  res.json({
    isPlaying: state.isPlaying,
    song: state.currentSong,
    progress: state.progress,
  })
})

// POST /api/next — switch to next song in queue
router.post('/next', (_req, res) => {
  const state = next()
  broadcastNowPlaying(state.currentSong, state.isPlaying, state.reason)
  res.json({
    isPlaying: state.isPlaying,
    song: state.currentSong,
    progress: state.progress,
    reason: state.reason,
  })
})

// POST /api/prev — switch to previous song in queue
router.post('/prev', (_req, res) => {
  const state = prev()
  broadcastNowPlaying(state.currentSong, state.isPlaying, state.reason)
  res.json({
    isPlaying: state.isPlaying,
    song: state.currentSong,
    progress: state.progress,
    reason: state.reason,
  })
})

// POST /api/volume — set volume (0-100)
router.post('/volume', (req, res) => {
  const { volume } = req.body || {}
  if (typeof volume !== 'number' || volume < 0 || volume > 100) {
    return res.status(400).json({ error: 'volume must be 0-100' })
  }
  const state = setVolume(volume)
  res.json({ volume: state.volume })
})

export default router