import cron from 'node-cron'
import { askClaude, executeActions } from './claude'
import { getTodayPlan, savePlan } from '../store/plan'
import { broadcastScheduleNotification, broadcastPlanUpdate } from '../ws'
import { generateWeeklyReport } from './weekly'

let schedulerStarted = false

export function startScheduler() {
  if (schedulerStarted) return
  schedulerStarted = true

  // Daily plan generation at 07:00
  cron.schedule('0 7 * * *', async () => {
    console.log('[Scheduler] Generating daily music plan...')
    try {
      const result = await askClaude('帮我生成今天的音乐播放计划，根据当前时间、天气和我的偏好安排每个时段的音乐')
      const enriched = await executeActions(result)

      const slots = enriched.plan_slots || enriched.memory_update?.plan_slots
      if (slots && Array.isArray(slots)) {
        const plan = {
          date: new Date().toISOString().slice(0, 10),
          slots,
          generatedAt: new Date().toISOString(),
        }
        savePlan(plan)
        broadcastPlanUpdate(plan)
        console.log('[Scheduler] Daily plan generated and broadcasted')
      }
    } catch (err: any) {
      console.error('[Scheduler] Plan generation failed:', err.message)
    }
  })

  // Schedule auto-play at different time slots
  const timeSlots = [
    { time: '30 7 * * *', scene: 'morning', keyword: '早晨 轻快' },
    { time: '0 9 * * *', scene: 'study', keyword: '学习 专注' },
    { time: '0 12 * * *', scene: 'noon', keyword: '午休 舒缓' },
    { time: '0 18 * * *', scene: 'relax', keyword: '下班 放松' },
    { time: '30 22 * * *', scene: 'sleep', keyword: '睡前 安静' },
  ]

  for (const slot of timeSlots) {
    cron.schedule(slot.time, async () => {
      console.log(`[Scheduler] Auto-play triggered: ${slot.scene} (${slot.keyword})`)
      broadcastScheduleNotification(slot.scene, slot.keyword)

      try {
        const result = await askClaude(`现在是${slot.scene}时段，请播放适合的音乐：${slot.keyword}`)
        await executeActions(result)
      } catch (err: any) {
        console.error(`[Scheduler] Auto-play failed for ${slot.scene}:`, err.message)
      }
    })
  }

  // Weekly report generation — every Sunday at 21:00
  cron.schedule('0 21 * * 0', async () => {
    console.log('[Scheduler] Generating weekly report...')
    try {
      const report = generateWeeklyReport()
      broadcastPlanUpdate({ type: 'weekly_report', report })
      console.log('[Scheduler] Weekly report generated and broadcasted')
    } catch (err: any) {
      console.error('[Scheduler] Weekly report generation failed:', err.message)
    }
  })

  console.log('[Scheduler] Cron jobs started (daily plan + 5 time slots + weekly report)')
}
