import { WebSocketServer, WebSocket } from 'ws'
import type { Server } from 'http'

interface WSMessage {
  type: string
  payload: any
}

const clients = new Set<WebSocket>()

let wss: WebSocketServer | null = null

export function initWebSocket(server: Server) {
  wss = new WebSocketServer({ server, path: '/ws' })

  wss.on('connection', (ws) => {
    clients.add(ws)
    console.log(`[WS] Client connected (total: ${clients.size})`)

    // Send current state on connect
    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString()) as WSMessage
        // Handle client messages if needed (e.g., request_state)
        if (msg.type === 'request_state') {
          // Client asks for current state — handled by route
        }
      } catch {
        // ignore malformed messages
      }
    })

    ws.on('close', () => {
      clients.delete(ws)
      console.log(`[WS] Client disconnected (total: ${clients.size})`)
    })

    ws.on('error', () => {
      clients.delete(ws)
    })

    // Send welcome message
    sendToClient(ws, { type: 'connected', payload: { message: 'Claudio WS connected' } })
  })

  console.log('[WS] WebSocket server initialized on /ws')
}

function sendToClient(ws: WebSocket, msg: WSMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg))
  }
}

export function broadcast(msg: WSMessage) {
  const data = JSON.stringify(msg)
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data)
    }
  }
}

// Broadcast helpers for common events
export function broadcastNowPlaying(song: any, isPlaying: boolean, reason?: string) {
  broadcast({
    type: 'now_playing',
    payload: { song, isPlaying, reason },
  })
}

export function broadcastQueue(queue: any[]) {
  broadcast({
    type: 'queue_update',
    payload: { queue },
  })
}

export function broadcastAgentReply(reply: string, reason?: string) {
  broadcast({
    type: 'agent_reply',
    payload: { reply, reason },
  })
}

export function broadcastScheduleNotification(scene: string, keyword: string) {
  broadcast({
    type: 'schedule_notify',
    payload: { scene, keyword },
  })
}

export function broadcastPlanUpdate(plan: any) {
  broadcast({
    type: 'plan_update',
    payload: { plan },
  })
}

export function getConnectedClients() {
  return clients.size
}
