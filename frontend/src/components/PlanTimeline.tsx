import { useState, useEffect } from 'react'
import { getTodayPlan, generatePlan } from '../api/client'
import { usePlayerStore } from '../store/playerStore'

interface PlanSlot {
  time: string
  scene: string
  mood: string
  keyword: string
  reason: string
}

interface DayPlan {
  date: string
  slots: PlanSlot[]
  generatedAt: string
}

const sceneIcons: Record<string, string> = {
  morning: '☀',
  study: '📖',
  noon: '🍽',
  relax: '☕',
  sleep: '☾',
  exercise: '🏃',
  commute: '🚌',
  work: '💻',
}

export function PlanTimeline() {
  const [plan, setPlan] = useState<DayPlan | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [currentMinute, setCurrentMinute] = useState('')
  const sendMessage = usePlayerStore(s => s.sendMessage)

  useEffect(() => {
    getTodayPlan()
      .then(setPlan)
      .catch(() => setPlan(null))
  }, [])

  // Update current time every 30 seconds so active slot auto-refreshes
  useEffect(() => {
    const update = () => {
      const now = new Date()
      setCurrentMinute(`${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`)
    }
    update()
    const timer = setInterval(update, 30000)
    return () => clearInterval(timer)
  }, [])

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      const result = await generatePlan()
      if (result.plan) {
        setPlan(result.plan)
      }
    } catch {
      sendMessage('帮我生成今天的音乐播放计划')
    } finally {
      setIsGenerating(false)
    }
  }

  const handlePlaySlot = (slot: PlanSlot) => {
    sendMessage(`播放适合${slot.scene}的音乐，${slot.keyword}`)
  }

  if (!plan) return null

  return (
    <div className="dashed-card-sm bg-zinc-900/30">
      <div className="p-3 border-b border-dashed border-zinc-800/30 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="label-tag text-yellow-400/70">today's plan</span>
          <span className="font-terminal text-xs text-zinc-500">{plan.date}</span>
          <span className="font-terminal text-xs text-zinc-400">{currentMinute}</span>
        </div>
        <button
          onClick={handleGenerate}
          disabled={isGenerating}
          className="font-terminal text-xs text-green-400/70 hover:text-green-400 dashed-card-sm px-2 py-1 btn-pulse transition-colors disabled:opacity-50"
        >
          {isGenerating ? '...' : '⟳'}
        </button>
      </div>

      <div className="p-3 space-y-2">
        {plan.slots.map((slot, i) => {
          const isActive = currentMinute >= slot.time && (i === plan.slots.length - 1 || currentMinute < plan.slots[i + 1].time)
          return (
            <div
              key={i}
              className={`flex items-center gap-3 p-2 ${
                isActive
                  ? 'dashed-card-active bg-orange-500/5'
                  : 'dashed-card-sm bg-zinc-900/20'
              }`}
            >
              <span className="font-terminal text-xs text-zinc-500 w-10">{slot.time}</span>
              <span className="text-sm">{sceneIcons[slot.scene] || '♪'}</span>
              <div className="flex-1 min-w-0">
                <p className={`font-terminal text-xs ${isActive ? 'text-orange-400 glow-orange' : 'text-zinc-400'} truncate`}>
                  {slot.scene} — {slot.keyword}
                </p>
              </div>
              <button
                onClick={() => handlePlaySlot(slot)}
                className="font-terminal text-xs text-zinc-500 hover:text-green-400 glow-green transition-colors"
                title="播放此时段"
              >
                ▶
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}