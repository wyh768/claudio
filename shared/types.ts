export interface Song {
  id: string
  name: string
  artist: string
  album: string
  cover: string
  url: string
  duration: number
}

export interface ChatRequest {
  message: string
}

export interface ChatResponse {
  reply: string
  action: string
  song?: Song
  reason: string
}

export interface PlayerState {
  isPlaying: boolean
  song?: Song
  progress: number
  reason: string
  queue: Song[]
}

export interface FeedbackRequest {
  songId: string
  feedback: 'like' | 'dislike'
  comment?: string
}

export interface HealthResponse {
  status: string
  timestamp: string
}