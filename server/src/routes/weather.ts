import { Router } from 'express'
import { getWeather } from '../services/weather'

const router = Router()

router.get('/weather', async (_req, res) => {
  const weather = await getWeather()
  res.json(weather)
})

export default router