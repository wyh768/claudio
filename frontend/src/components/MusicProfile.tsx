import { useState, useEffect } from 'react'
import { getProfile, rebuildProfile as apiRebuildProfile } from '../api/client'

interface ArtistStat {
  name: string
  playCount: number
  likedCount: number
}

interface GenreStat {
  name: string
  count: number
}

interface TimeSlotStat {
  slot: string
  playCount: number
  topArtists: string[]
}

interface MoodStat {
  mood: string
  count: number
}

interface MusicProfileData {
  topArtists: ArtistStat[]
  topGenres: GenreStat[]
  listeningPatterns: TimeSlotStat[]
  moodDistribution: MoodStat[]
  totalPlays: number
  totalLikes: number
  totalDislikes: number
  uniqueArtists: number
  avgDailyPlays: number
  updatedAt: string
}

const defaultProfile: MusicProfileData = {
  topArtists: [],
  topGenres: [],
  listeningPatterns: [],
  moodDistribution: [],
  totalPlays: 0,
  totalLikes: 0,
  totalDislikes: 0,
  uniqueArtists: 0,
  avgDailyPlays: 0,
  updatedAt: '',
}

const slotLabels: Record<string, string> = {
  morning: '早晨',
  forenoon: '上午',
  noon: '午间',
  afternoon: '下午',
  evening: '傍晚',
  night: '深夜',
}

export function MusicProfile() {
  const [profile, setProfile] = useState<MusicProfileData>(defaultProfile)
  const [rebuilding, setRebuilding] = useState(false)

  useEffect(() => {
    loadProfile()
  }, [])

  const loadProfile = async () => {
    try {
      const data = await getProfile()
      setProfile({ ...defaultProfile, ...data })
    } catch { /* ignore */ }
  }

  const handleRebuild = async () => {
    setRebuilding(true)
    try {
      const data = await apiRebuildProfile()
      setProfile({ ...defaultProfile, ...data })
    } catch { /* ignore */ }
    setRebuilding(false)
  }

  const maxPlayCount = Math.max(...profile.topArtists.map(a => a.playCount), 1)
  const maxGenreCount = Math.max(...profile.topGenres.map(g => g.count), 1)
  const maxMoodCount = Math.max(...profile.moodDistribution.map(m => m.count), 1)

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="dashed-card-sm p-3 bg-zinc-900/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="label-tag text-green-400/70">music profile</span>
            <span className="font-terminal text-xs text-zinc-500">音乐画像</span>
          </div>
          <button
            onClick={handleRebuild}
            disabled={rebuilding}
            className="font-terminal text-xs text-green-400/60 hover:text-green-400 disabled:opacity-50"
          >
            {rebuilding ? 'REBUILDING...' : 'REBUILD'}
          </button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-4 gap-2">
        <div className="dashed-card-sm p-2 bg-zinc-900/30 text-center">
          <p className="font-terminal text-lg text-orange-300 glow-orange">{profile.totalPlays}</p>
          <p className="font-terminal text-[9px] text-zinc-500">PLAYS</p>
        </div>
        <div className="dashed-card-sm p-2 bg-zinc-900/30 text-center">
          <p className="font-terminal text-lg text-green-300">{profile.totalLikes}</p>
          <p className="font-terminal text-[9px] text-zinc-500">LIKES</p>
        </div>
        <div className="dashed-card-sm p-2 bg-zinc-900/30 text-center">
          <p className="font-terminal text-lg text-red-300">{profile.totalDislikes}</p>
          <p className="font-terminal text-[9px] text-zinc-500">DISLIKES</p>
        </div>
        <div className="dashed-card-sm p-2 bg-zinc-900/30 text-center">
          <p className="font-terminal text-lg text-yellow-300">{profile.avgDailyPlays}</p>
          <p className="font-terminal text-[9px] text-zinc-500">AVG/DAY</p>
        </div>
      </div>

      {/* Top Artists */}
      {profile.topArtists.length > 0 && (
        <div className="dashed-card-sm bg-zinc-900/30 p-3">
          <span className="label-tag text-orange-400/70">top artists</span>
          <div className="space-y-2 mt-2">
            {profile.topArtists.slice(0, 5).map((artist, i) => (
              <div key={artist.name} className="flex items-center gap-2">
                <span className="font-terminal text-xs text-zinc-500 w-4">{i + 1}</span>
                <span className="font-terminal text-xs text-zinc-300 flex-1 truncate">{artist.name}</span>
                <div className="w-20 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full progress-bar rounded-full"
                    style={{ width: `${(artist.playCount / maxPlayCount) * 100}%` }}
                  />
                </div>
                <span className="font-terminal text-[10px] text-zinc-500 w-6 text-right">{artist.playCount}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Genres */}
      {profile.topGenres.length > 0 && (
        <div className="dashed-card-sm bg-zinc-900/30 p-3">
          <span className="label-tag text-yellow-400/70">top genres</span>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {profile.topGenres.slice(0, 8).map(genre => (
              <span
                key={genre.name}
                className="font-terminal text-xs px-2 py-1 dashed-card-sm bg-yellow-500/10 text-yellow-300"
                style={{ opacity: 0.5 + (genre.count / maxGenreCount) * 0.5 }}
              >
                {genre.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Listening Patterns */}
      {profile.listeningPatterns.length > 0 && (
        <div className="dashed-card-sm bg-zinc-900/30 p-3">
          <span className="label-tag text-green-400/70">listening patterns</span>
          <div className="space-y-2 mt-2">
            {profile.listeningPatterns.map(pattern => (
              <div key={pattern.slot} className="flex items-center gap-2">
                <span className="font-terminal text-xs text-zinc-400 w-10">
                  {slotLabels[pattern.slot] || pattern.slot}
                </span>
                <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-400/60 rounded-full"
                    style={{
                      width: `${Math.min((pattern.playCount / Math.max(...profile.listeningPatterns.map(p => p.playCount), 1)) * 100, 100)}%`,
                    }}
                  />
                </div>
                <span className="font-terminal text-[10px] text-zinc-500">{pattern.playCount}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mood Distribution */}
      {profile.moodDistribution.length > 0 && (
        <div className="dashed-card-sm bg-zinc-900/30 p-3">
          <span className="label-tag text-purple-400/70">mood distribution</span>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {profile.moodDistribution.map(mood => (
              <span
                key={mood.mood}
                className="font-terminal text-xs px-2 py-1 dashed-card-sm bg-purple-500/10 text-purple-300"
                style={{ opacity: 0.5 + (mood.count / maxMoodCount) * 0.5 }}
              >
                {mood.mood} ({mood.count})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Last Updated */}
      {profile.updatedAt && (
        <div className="text-center py-1">
          <p className="font-terminal text-[10px] text-zinc-600">
            Updated: {new Date(profile.updatedAt).toLocaleString('zh-CN')}
          </p>
        </div>
      )}
    </div>
  )
}
