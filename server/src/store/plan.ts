import fs from 'fs'
import path from 'path'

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

const DATA_DIR = path.resolve(process.cwd(), 'data')
const PLAN_FILE = path.join(DATA_DIR, 'today-plan.json')

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
}

const defaultPlan: DayPlan = {
  date: new Date().toISOString().slice(0, 10),
  slots: [
    { time: '07:30', scene: 'morning', mood: 'bright_gentle', keyword: '早晨 轻快', reason: '早晨需要逐渐唤醒，不宜过于吵闹' },
    { time: '09:00', scene: 'study', mood: 'calm_focus', keyword: '学习 专注 轻音乐', reason: '上午适合进入专注状态' },
    { time: '12:00', scene: 'noon', mood: 'relaxing', keyword: '午休 舒缓', reason: '午休时间放松身心' },
    { time: '18:00', scene: 'relax', mood: 'warm_calm', keyword: '下班 放松', reason: '晚饭后轻松音乐' },
    { time: '22:30', scene: 'sleep', mood: 'calm_cozy', keyword: '睡前 安静', reason: '睡前降低刺激，帮助放松' },
  ],
  generatedAt: new Date().toISOString(),
}

export function getTodayPlan(): DayPlan {
  ensureDataDir()
  const today = new Date().toISOString().slice(0, 10)

  if (!fs.existsSync(PLAN_FILE)) {
    writePlan(defaultPlan)
    return { ...defaultPlan }
  }

  try {
    const plan = JSON.parse(fs.readFileSync(PLAN_FILE, 'utf-8')) as DayPlan
    // If plan is from a different day, regenerate
    if (plan.date !== today) {
      const updated = { ...defaultPlan, date: today, generatedAt: new Date().toISOString() }
      writePlan(updated)
      return updated
    }
    return plan
  } catch {
    writePlan(defaultPlan)
    return { ...defaultPlan }
  }
}

export function savePlan(plan: DayPlan): DayPlan {
  ensureDataDir()
  writePlan(plan)
  return plan
}

function writePlan(plan: DayPlan) {
  ensureDataDir()
  fs.writeFileSync(PLAN_FILE, JSON.stringify(plan, null, 2), 'utf-8')
}