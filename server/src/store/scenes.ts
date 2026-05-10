import fs from 'fs'
import path from 'path'

export interface SceneMode {
  id: string
  name: string
  icon: string
  mood: string
  bpmRange: string
  keywords: string[]
  languages: string[]
  isPreset: boolean
}

const DATA_DIR = path.resolve(process.cwd(), 'data')
const SCENES_FILE = path.join(DATA_DIR, 'scenes.json')

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
}

const presetScenes: SceneMode[] = [
  { id: 'deep-focus', name: '深度专注', icon: '🎯', mood: 'calm_focus', bpmRange: '60-80', keywords: ['专注', '纯音乐', '学习'], languages: ['chinese', 'english'], isPreset: true },
  { id: 'workout', name: '健身', icon: '💪', mood: 'energetic', bpmRange: '120-150', keywords: ['运动', '节奏', '动感'], languages: ['chinese', 'english'], isPreset: true },
  { id: 'commute', name: '通勤', icon: '🚌', mood: 'bright_gentle', bpmRange: '90-120', keywords: ['通勤', '路上', '流行'], languages: ['chinese', 'english'], isPreset: true },
  { id: 'party', name: '派对', icon: '🎉', mood: 'energetic', bpmRange: '120-140', keywords: ['派对', '舞曲', '热门'], languages: ['chinese', 'english', 'japanese', 'korean'], isPreset: true },
  { id: 'meditation', name: '冥想', icon: '🧘', mood: 'calm_cozy', bpmRange: '40-60', keywords: ['冥想', '自然', '放松'], languages: ['chinese', 'english'], isPreset: true },
  { id: 'sleep', name: '睡前', icon: '🌙', mood: 'calm_cozy', bpmRange: '40-70', keywords: ['睡前', '安静', '舒缓'], languages: ['chinese', 'english'], isPreset: true },
]

export function getScenes(): SceneMode[] {
  ensureDataDir()
  if (!fs.existsSync(SCENES_FILE)) {
    writeScenes(presetScenes)
    return [...presetScenes]
  }
  try {
    const raw = JSON.parse(fs.readFileSync(SCENES_FILE, 'utf-8'))
    // Always include presets + custom
    const custom = raw.filter((s: SceneMode) => !s.isPreset)
    return [...presetScenes, ...custom]
  } catch {
    return [...presetScenes]
  }
}

function writeScenes(scenes: SceneMode[]) {
  ensureDataDir()
  fs.writeFileSync(SCENES_FILE, JSON.stringify(scenes, null, 2), 'utf-8')
}

export function addScene(scene: Omit<SceneMode, 'id' | 'isPreset'>): SceneMode {
  const scenes = getScenes()
  const newScene: SceneMode = {
    ...scene,
    id: `custom-${Date.now()}`,
    isPreset: false,
  }
  scenes.push(newScene)
  writeScenes(scenes)
  return newScene
}

export function updateScene(id: string, updates: Partial<SceneMode>): SceneMode | null {
  const scenes = getScenes()
  const idx = scenes.findIndex(s => s.id === id)
  if (idx === -1) return null
  if (scenes[idx].isPreset) return null // can't edit presets
  scenes[idx] = { ...scenes[idx], ...updates, id, isPreset: false }
  writeScenes(scenes)
  return scenes[idx]
}

export function deleteScene(id: string): boolean {
  const scenes = getScenes()
  const idx = scenes.findIndex(s => s.id === id)
  if (idx === -1) return false
  if (scenes[idx].isPreset) return false
  scenes.splice(idx, 1)
  writeScenes(scenes)
  return true
}
