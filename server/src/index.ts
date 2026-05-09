import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import { createServer } from 'http'
import healthRouter from './routes/health'
import playerRouter from './routes/player'
import chatRouter from './routes/chat'
import feedbackRouter from './routes/feedback'
import weatherRouter from './routes/weather'
import planRouter from './routes/plan'
import musicRouter from './routes/music'
import ttsRouter from './routes/tts'
import { initWebSocket } from './ws'
import { startScheduler } from './services/scheduler'

dotenv.config({ path: path.resolve(process.cwd(), '../.env') })
dotenv.config()

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors())
app.use(express.json())

app.use('/api', healthRouter)
app.use('/api', playerRouter)
app.use('/api', chatRouter)
app.use('/api', feedbackRouter)
app.use('/api', weatherRouter)
app.use('/api', planRouter)
app.use('/api', musicRouter)
app.use('/api', ttsRouter)

const server = createServer(app)

// Initialize WebSocket
initWebSocket(server)

// Start cron scheduler
startScheduler()

server.listen(PORT, () => {
  console.log(`Claudio server running on http://localhost:${PORT}`)
  console.log(`WebSocket available on ws://localhost:${PORT}/ws`)
})