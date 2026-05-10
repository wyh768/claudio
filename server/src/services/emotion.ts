// Emotion detection service — analyzes user input text and contextual signals

export type Emotion = 'happy' | 'sad' | 'anxious' | 'calm' | 'excited' | 'tired' | 'focused' | 'nostalgic' | 'angry' | 'neutral'

export interface EmotionResult {
  emotion: Emotion
  confidence: number
  moodMapping: string   // maps to Agent mood
  description: string   // Chinese description
}

// Keyword-based emotion detection rules
const emotionRules: { emotion: Emotion; keywords: string[]; mood: string; desc: string }[] = [
  { emotion: 'happy', keywords: ['开心', '快乐', '高兴', '棒', '太好了', '哈哈', '好开心', '爽', 'happy', 'great', 'awesome'], mood: 'bright_gentle', desc: '开心' },
  { emotion: 'sad', keywords: ['难过', '伤心', '悲伤', '哭', '失落', '心痛', '遗憾', 'sad', 'upset', 'down'], mood: 'warm_calm', desc: '悲伤' },
  { emotion: 'anxious', keywords: ['焦虑', '紧张', '担心', '不安', '压力', '烦', '急', 'anxious', 'stressed', 'nervous'], mood: 'calm_focus', desc: '焦虑' },
  { emotion: 'calm', keywords: ['平静', '放松', '安宁', '安静', '舒适', '惬意', 'calm', 'relaxed', 'peaceful'], mood: 'relaxing', desc: '平静' },
  { emotion: 'excited', keywords: ['兴奋', '激动', '期待', '太棒了', '超开心', 'excited', 'thrilled', 'pumped'], mood: 'energetic', desc: '兴奋' },
  { emotion: 'tired', keywords: ['累', '疲惫', '困', '乏', '没精神', '倦', 'tired', 'exhausted', 'sleepy'], mood: 'calm_cozy', desc: '疲惫' },
  { emotion: 'focused', keywords: ['专注', '学习', '工作', '集中', '认真', 'focus', 'study', 'work'], mood: 'calm_focus', desc: '专注' },
  { emotion: 'nostalgic', keywords: ['怀念', '回忆', '从前', '曾经', '想念', '当年', '怀旧', 'nostalgic', 'miss'], mood: 'warm_calm', desc: '怀旧' },
  { emotion: 'angry', keywords: ['生气', '愤怒', '烦死', '气死', '受不了', 'angry', 'mad', 'frustrated'], mood: 'energetic', desc: '烦躁' },
]

// Emotion → mood mapping for fallback
const emotionToMood: Record<Emotion, string> = {
  happy: 'bright_gentle',
  sad: 'warm_calm',
  anxious: 'calm_focus',
  calm: 'relaxing',
  excited: 'energetic',
  tired: 'calm_cozy',
  focused: 'calm_focus',
  nostalgic: 'warm_calm',
  angry: 'energetic',
  neutral: 'unknown',
}

// Time-based emotion tendency
function getTimeEmotion(): { emotion: Emotion; weight: number } {
  const hour = new Date().getHours()
  if (hour >= 6 && hour < 9) return { emotion: 'calm', weight: 0.2 }
  if (hour >= 9 && hour < 12) return { emotion: 'focused', weight: 0.15 }
  if (hour >= 12 && hour < 14) return { emotion: 'tired', weight: 0.15 }
  if (hour >= 14 && hour < 18) return { emotion: 'focused', weight: 0.1 }
  if (hour >= 18 && hour < 21) return { emotion: 'calm', weight: 0.15 }
  return { emotion: 'tired', weight: 0.2 }
}

// Detect emotion from text input
export function detectEmotion(text: string): EmotionResult {
  const lower = text.toLowerCase()
  let bestMatch: { emotion: Emotion; score: number; mood: string; desc: string } = {
    emotion: 'neutral', score: 0, mood: 'unknown', desc: '平静',
  }

  for (const rule of emotionRules) {
    let score = 0
    for (const keyword of rule.keywords) {
      if (lower.includes(keyword)) {
        score += keyword.length // longer keywords = stronger signal
      }
    }
    if (score > bestMatch.score) {
      bestMatch = { emotion: rule.emotion, score, mood: rule.mood, desc: rule.desc }
    }
  }

  // If no keyword match, check time-based tendency
  if (bestMatch.score === 0) {
    const timeEmotion = getTimeEmotion()
    bestMatch = {
      emotion: timeEmotion.emotion,
      score: timeEmotion.weight,
      mood: emotionToMood[timeEmotion.emotion],
      desc: getEmotionDesc(timeEmotion.emotion),
    }
  }

  const confidence = Math.min(bestMatch.score / 5, 1) // normalize to 0-1

  return {
    emotion: bestMatch.emotion,
    confidence,
    moodMapping: bestMatch.mood,
    description: bestMatch.desc,
  }
}

// Get mood mapping for a given emotion
export function emotionToMoodMapping(emotion: Emotion): string {
  return emotionToMood[emotion] || 'unknown'
}

function getEmotionDesc(emotion: Emotion): string {
  const rule = emotionRules.find(r => r.emotion === emotion)
  return rule?.desc || '平静'
}

// Get all emotions for UI display
export function getAllEmotions(): { emotion: Emotion; desc: string; icon: string }[] {
  return [
    { emotion: 'happy', desc: '开心', icon: '😊' },
    { emotion: 'calm', desc: '平静', icon: '😌' },
    { emotion: 'focused', desc: '专注', icon: '🎯' },
    { emotion: 'excited', desc: '兴奋', icon: '🎉' },
    { emotion: 'tired', desc: '疲惫', icon: '😴' },
    { emotion: 'sad', desc: '悲伤', icon: '😢' },
    { emotion: 'anxious', desc: '焦虑', icon: '😰' },
    { emotion: 'nostalgic', desc: '怀旧', icon: '🌅' },
    { emotion: 'angry', desc: '烦躁', icon: '😤' },
    { emotion: 'neutral', desc: '平静', icon: '😐' },
  ]
}
