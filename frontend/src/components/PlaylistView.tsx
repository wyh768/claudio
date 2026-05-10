import { useState } from 'react'
import { createSmartPlaylist } from '../api/client'
import { usePlayerStore } from '../store/playerStore'

interface SongItem {
  id: string
  name: string
  artist: string
  album: string
  cover: string
  url: string
  duration: number
}

export function PlaylistView() {
  const [keyword, setKeyword] = useState('')
  const [selectedScene, setSelectedScene] = useState('')
  const [generating, setGenerating] = useState(false)
  const [playlist, setPlaylist] = useState<SongItem[]>([])
  const [error, setError] = useState('')

  const currentSong = usePlayerStore(s => s.currentSong)
  const emotion = usePlayerStore(s => s.emotion)

  const sceneOptions = [
    { value: '', label: '自动' },
    { value: 'deep-focus', label: '深度专注' },
    { value: 'workout', label: '健身' },
    { value: 'commute', label: '通勤' },
    { value: 'party', label: '派对' },
    { value: 'meditation', label: '冥想' },
    { value: 'sleep', label: '睡前' },
  ]

  const handleGenerate = async () => {
    setGenerating(true)
    setError('')
    try {
      const result = await createSmartPlaylist({
        scene: selectedScene || undefined,
        emotion: emotion?.emotion || undefined,
        keyword: keyword || undefined,
        count: 15,
        autoPlay: true,
      })
      setPlaylist(result.songs || [])
    } catch (err: any) {
      setError('歌单生成失败，请重试')
    }
    setGenerating(false)
  }

  const handlePlaySong = (song: SongItem) => {
    // Use store to play the song from playlist
    const store = usePlayerStore.getState()
    if (playlist.length > 0) {
      // Set the full playlist as queue, then play the specific song
      import('../api/client').then(api => {
        api.createSmartPlaylist({
          scene: selectedScene || undefined,
          emotion: emotion?.emotion || undefined,
          keyword: keyword || undefined,
          count: 15,
          autoPlay: false,
        }).then(result => {
          if (result.songs) {
            // Find and play the specific song
            const idx = result.songs.findIndex((s: SongItem) => s.id === song.id)
            if (idx >= 0) {
              store.triggerSmartPlaylist({
                scene: selectedScene || undefined,
                keyword: keyword || undefined,
              })
            }
          }
        }).catch(() => {})
      })
    }
  }

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="dashed-card-sm p-3 bg-zinc-900/30">
        <div className="flex items-center gap-2">
          <span className="label-tag text-green-400/70">smart playlist</span>
          <span className="font-terminal text-xs text-zinc-500">智能歌单</span>
        </div>
      </div>

      {/* Generator Controls */}
      <div className="dashed-card-sm bg-zinc-900/30 p-3 space-y-2">
        {/* Scene Selector */}
        <div>
          <span className="font-terminal text-[10px] text-zinc-500">SCENE</span>
          <div className="flex flex-wrap gap-1 mt-1">
            {sceneOptions.map(opt => (
              <button
                key={opt.value}
                onClick={() => setSelectedScene(opt.value)}
                className={`font-terminal text-xs px-2 py-1 dashed-card-sm transition-colors ${
                  selectedScene === opt.value
                    ? 'bg-green-500/15 text-green-300 border-green-500/40'
                    : 'bg-zinc-900/40 text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Keyword Input */}
        <div>
          <span className="font-terminal text-[10px] text-zinc-500">KEYWORD</span>
          <input
            type="text"
            value={keyword}
            onChange={e => setKeyword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleGenerate()}
            className="w-full mt-1 bg-zinc-900/80 border border-dashed border-zinc-700/50 text-white font-terminal text-sm px-3 py-1.5 hand-drawn-sm focus:border-green-500/50 focus:outline-none placeholder:text-zinc-600"
            placeholder="输入关键词（可选）"
          />
        </div>

        {/* Emotion Indicator */}
        {emotion && emotion.emotion !== 'neutral' && (
          <div className="flex items-center gap-2">
            <span className="font-terminal text-[10px] text-zinc-500">EMOTION</span>
            <span className="font-terminal text-xs text-purple-300">{emotion.description} ({Math.round(emotion.confidence * 100)}%)</span>
          </div>
        )}

        {/* Generate Button */}
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="dashed-card-sm w-full py-2 text-green-400 font-terminal text-sm hover:bg-green-500/10 btn-pulse transition-colors disabled:opacity-50"
        >
          {generating ? 'GENERATING...' : '⚡ GENERATE SMART PLAYLIST'}
        </button>

        {error && (
          <p className="font-terminal text-xs text-red-400">{error}</p>
        )}
      </div>

      {/* Playlist Results */}
      {playlist.length > 0 && (
        <div className="dashed-card-sm bg-zinc-900/30 p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="label-tag text-orange-400/70">playlist</span>
            <span className="font-terminal text-[10px] text-zinc-500">{playlist.length} songs</span>
          </div>
          <div className="space-y-1 max-h-[300px] overflow-y-auto">
            {playlist.map((song, i) => (
              <button
                key={song.id}
                onClick={() => handlePlaySong(song)}
                className={`w-full flex items-center gap-2 py-1.5 px-1 hover:bg-zinc-800/40 transition-colors text-left ${
                  currentSong?.id === song.id ? 'bg-orange-500/10' : ''
                }`}
              >
                <span className="font-terminal text-[10px] text-zinc-600 w-4">{i + 1}</span>
                {song.cover ? (
                  <img src={song.cover} alt="" className="w-8 h-8 rounded object-cover flex-shrink-0" />
                ) : (
                  <div className="w-8 h-8 rounded bg-zinc-800 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs">♪</span>
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className={`font-terminal text-xs truncate ${currentSong?.id === song.id ? 'text-orange-300' : 'text-zinc-300'}`}>
                    {song.name}
                  </p>
                  <p className="font-terminal text-[10px] text-zinc-600 truncate">{song.artist}</p>
                </div>
                <span className="font-terminal text-[10px] text-zinc-600 flex-shrink-0">
                  {song.duration ? formatDuration(song.duration) : ''}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
