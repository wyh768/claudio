export interface MockSong {
  id: string
  name: string
  artist: string
  album: string
  cover: string
  url: string
  duration: number
}

export const mockSongs: MockSong[] = [
  {
    id: 'mock-1',
    name: '夜曲',
    artist: '周杰伦',
    album: '十一月的萧邦',
    cover: '',
    url: '',
    duration: 245,
  },
  {
    id: 'mock-2',
    name: '晴天',
    artist: '周杰伦',
    album: '叶惠美',
    cover: '',
    url: '',
    duration: 269,
  },
  {
    id: 'mock-3',
    name: 'Lofi Study Beats',
    artist: 'ChilledCow',
    album: 'Lofi Hip Hop Radio',
    cover: '',
    url: '',
    duration: 180,
  },
  {
    id: 'mock-4',
    name: 'River Flows in You',
    artist: 'Yiruma',
    album: 'First Love',
    cover: '',
    url: '',
    duration: 203,
  },
  {
    id: 'mock-5',
    name: '七里香',
    artist: '周杰伦',
    album: '七里香',
    cover: '',
    url: '',
    duration: 299,
  },
]

export interface MockChatResponse {
  reply: string
  reason: string
  songIndex: number | null
}

export function getMockResponse(message: string): MockChatResponse {
  const lower = message.toLowerCase()

  if (lower.includes('学习') || lower.includes('专注') || lower.includes('写作业')) {
    return {
      reply: '好的，我给你放一些适合专注学习的音乐。',
      reason: '当前场景是学习，选择节奏稳定、干扰较少的 Lo-fi 音乐。',
      songIndex: 2,
    }
  }

  if (lower.includes('安静') || lower.includes('累') || lower.includes('放松')) {
    return {
      reply: '放点安静舒缓的歌，帮你放松一下。',
      reason: '检测到疲惫情绪，推荐低 BPM、柔和的钢琴曲。',
      songIndex: 3,
    }
  }

  if (lower.includes('换一首') || lower.includes('下一首') || lower.includes('切歌')) {
    return {
      reply: '好的，切换到下一首。',
      reason: '根据你的偏好推荐下一首。',
      songIndex: null,
    }
  }

  if (lower.includes('喜欢') || lower.includes('不错')) {
    return {
      reply: '已记录你的偏好，以后会多放类似的歌曲。',
      reason: '正反馈已记录，将增加类似风格推荐。',
      songIndex: null,
    }
  }

  if (lower.includes('不喜欢') || lower.includes('吵') || lower.includes('太闹')) {
    return {
      reply: '明白了，以后减少这种风格的歌曲。',
      reason: '负反馈已记录，将减少类似推荐。',
      songIndex: null,
    }
  }

  if (lower.includes('周杰伦') || lower.includes('jay')) {
    return {
      reply: '好的，给你放周杰伦的歌。',
      reason: '明确指定歌手，从周杰伦热门歌曲中选择。',
      songIndex: 1,
    }
  }

  return {
    reply: '收到，让我想想该放什么...',
    reason: '基于你的偏好和当前时间推荐。',
    songIndex: 0,
  }
}