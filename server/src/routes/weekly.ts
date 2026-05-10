import { Router } from 'express'
import { getWeeklyReport, generateWeeklyReport } from '../services/weekly'
import { broadcastPlanUpdate } from '../ws'

const router = Router()

// GET /api/weekly — get latest weekly report
router.get('/weekly', (_req, res) => {
  const report = getWeeklyReport()
  if (!report) {
    return res.json({ hasReport: false, report: null })
  }
  res.json({ hasReport: true, report })
})

// POST /api/weekly/generate — generate weekly report
router.post('/weekly/generate', async (_req, res) => {
  try {
    const report = generateWeeklyReport()
    broadcastPlanUpdate({ type: 'weekly_report', report })
    res.json({ hasReport: true, report })
  } catch (err: any) {
    console.error('Weekly report generation error:', err.message)
    res.status(500).json({ error: 'Weekly report generation failed', detail: err.message })
  }
})

export default router
