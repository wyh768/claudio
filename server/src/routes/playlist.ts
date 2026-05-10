import { Router } from 'express'
import { createSmartPlaylist } from '../services/playlist'
import { setQueue, addAndPlay } from '../store/state'
import { broadcastNowPlaying, broadcastQueue } from '../ws'

const router = Router()

// POST /api/playlist/smart — generate smart playlist
router.post('/playlist/smart', async (req, res) => {
  const { scene, emotion, emotionText, keyword, count, autoPlay } = req.body || {}

  try {
    const songs = await createSmartPlaylist({ scene, emotion, emotionText, keyword, count })

    if (songs.length > 0) {
      setQueue(songs)
      broadcastQueue(songs)

      if (autoPlay !== false) {
        const state = addAndPlay(songs[0])
        broadcastNowPlaying(state.currentSong, state.isPlaying, state.reason)
      }
    }

    res.json({
      songs,
      count: songs.length,
      ...(songs.length > 0 && autoPlay !== false ? {
        song: songs[0],
        isPlaying: true,
        reason: `智能歌单：${scene || emotion || keyword || '个性化推荐'}`,
      } : {}),
    })
  } catch (err: any) {
    console.error('Smart playlist error:', err.message)
    res.status(500).json({ error: 'Smart playlist generation failed', detail: err.message })
  }
})

export default router
