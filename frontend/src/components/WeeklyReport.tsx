import { useState, useEffect } from 'react'
import { getWeeklyReport, generateWeeklyReport } from '../api/client'

interface WeeklyReportData {
  weekStart: string
  weekEnd: string
  totalPlays: number
  topArtists: { name: string; plays: number }[]
  topGenres: string[]
  moodSummary: { mood: string; count: number }[]
  newDiscoveries: { name: string; artist: string }[]
  highlights: string[]
  recommendations: string[]
  generatedAt: string
}

export function WeeklyReport() {
  const [report, setReport] = useState<WeeklyReportData | null>(null)
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)

  useEffect(() => {
    loadReport()
  }, [])

  const loadReport = async () => {
    setLoading(true)
    try {
      const data = await getWeeklyReport()
      if (data.hasReport && data.report) {
        setReport(data.report)
      }
    } catch { /* ignore */ }
    setLoading(false)
  }

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      const data = await generateWeeklyReport()
      if (data.report) {
        setReport(data.report)
      }
    } catch { /* ignore */ }
    setGenerating(false)
  }

  if (loading) {
    return (
      <div className="dashed-card-sm p-4 bg-zinc-900/30 text-center">
        <span className="font-terminal text-xs text-zinc-500">LOADING REPORT...</span>
      </div>
    )
  }

  if (!report) {
    return (
      <div className="dashed-card-sm p-4 bg-zinc-900/30 text-center space-y-3">
        <span className="label-tag text-yellow-400/70">weekly report</span>
        <p className="font-terminal text-xs text-zinc-500">暂无周报数据</p>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="dashed-card-sm px-4 py-1.5 text-yellow-400 font-terminal text-sm hover:bg-yellow-500/10 btn-pulse transition-colors disabled:opacity-50"
        >
          {generating ? 'GENERATING...' : 'GENERATE REPORT'}
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="dashed-card-sm p-3 bg-zinc-900/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="label-tag text-yellow-400/70">weekly report</span>
            <span className="font-terminal text-xs text-zinc-500">每周音乐报告</span>
          </div>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="font-terminal text-xs text-yellow-400/60 hover:text-yellow-400 disabled:opacity-50"
          >
            {generating ? '...' : 'REFRESH'}
          </button>
        </div>
        <p className="font-terminal text-[10px] text-zinc-600 mt-1">
          {report.weekStart} ~ {report.weekEnd}
        </p>
      </div>

      {/* Highlights */}
      {report.highlights.length > 0 && (
        <div className="dashed-card-sm p-3 bg-yellow-500/5">
          <span className="label-tag text-orange-400/70">highlights</span>
          <div className="space-y-1 mt-2">
            {report.highlights.map((h, i) => (
              <p key={i} className="font-terminal text-xs text-zinc-300">
                ◈ {h}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="dashed-card-sm p-2 bg-zinc-900/30 text-center">
          <p className="font-terminal text-lg text-orange-300 glow-orange">{report.totalPlays}</p>
          <p className="font-terminal text-[9px] text-zinc-500">PLAYS</p>
        </div>
        <div className="dashed-card-sm p-2 bg-zinc-900/30 text-center">
          <p className="font-terminal text-lg text-green-300">{report.topArtists.length}</p>
          <p className="font-terminal text-[9px] text-zinc-500">TOP ARTISTS</p>
        </div>
        <div className="dashed-card-sm p-2 bg-zinc-900/30 text-center">
          <p className="font-terminal text-lg text-yellow-300">{report.newDiscoveries.length}</p>
          <p className="font-terminal text-[9px] text-zinc-500">DISCOVERIES</p>
        </div>
      </div>

      {/* Top Artists */}
      {report.topArtists.length > 0 && (
        <div className="dashed-card-sm bg-zinc-900/30 p-3">
          <span className="label-tag text-green-400/70">top artists</span>
          <div className="space-y-1 mt-2">
            {report.topArtists.slice(0, 5).map((artist, i) => (
              <div key={artist.name} className="flex items-center gap-2">
                <span className="font-terminal text-xs text-zinc-500 w-4">{i + 1}</span>
                <span className="font-terminal text-xs text-zinc-300 flex-1">{artist.name}</span>
                <span className="font-terminal text-[10px] text-zinc-500">{artist.plays} plays</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Genres */}
      {report.topGenres.length > 0 && (
        <div className="dashed-card-sm bg-zinc-900/30 p-3">
          <span className="label-tag text-orange-400/70">top genres</span>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {report.topGenres.map(genre => (
              <span key={genre} className="font-terminal text-xs px-2 py-1 dashed-card-sm bg-orange-500/10 text-orange-300">
                {genre}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* New Discoveries */}
      {report.newDiscoveries.length > 0 && (
        <div className="dashed-card-sm bg-zinc-900/30 p-3">
          <span className="label-tag text-green-400/70">new discoveries</span>
          <div className="space-y-1 mt-2">
            {report.newDiscoveries.map((song, i) => (
              <p key={i} className="font-terminal text-xs text-zinc-300">
                ♡ {song.name} — {song.artist}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Mood Summary */}
      {report.moodSummary.length > 0 && (
        <div className="dashed-card-sm bg-zinc-900/30 p-3">
          <span className="label-tag text-purple-400/70">mood summary</span>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {report.moodSummary.map(mood => (
              <span key={mood.mood} className="font-terminal text-xs px-2 py-1 dashed-card-sm bg-purple-500/10 text-purple-300">
                {mood.mood} ({mood.count})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Recommendations */}
      {report.recommendations.length > 0 && (
        <div className="dashed-card-sm bg-zinc-900/30 p-3">
          <span className="label-tag text-yellow-400/70">recommendations</span>
          <div className="space-y-1 mt-2">
            {report.recommendations.map((rec, i) => (
              <p key={i} className="font-terminal text-xs text-zinc-400">
                → {rec}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
