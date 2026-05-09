import { Router } from 'express'
import { getTodayPlan, savePlan } from '../store/plan'
import { askClaude, executeActions } from '../services/claude'

const router = Router()

router.get('/plan/today', (_req, res) => {
  res.json(getTodayPlan())
})

router.post('/plan/generate', async (_req, res) => {
  try {
    const result = await askClaude('帮我生成今天的音乐播放计划，根据当前时间、天气和我的偏好安排每个时段的音乐')
    const enriched = await executeActions(result)

    // Extract plan from agent response if it provides one
    const slots = enriched.plan_slots || enriched.memory_update?.plan_slots
    if (slots && Array.isArray(slots)) {
      const plan = {
        date: new Date().toISOString().slice(0, 10),
        slots,
        generatedAt: new Date().toISOString(),
      }
      savePlan(plan)
      res.json({ ...enriched, plan })
    } else {
      // Agent didn't return plan structure — use default plan
      res.json({ ...enriched, plan: getTodayPlan() })
    }
  } catch (err: any) {
    console.error('Plan generation error:', err.message)
    res.status(500).json({ error: 'Plan generation failed', detail: err.message })
  }
})

export default router