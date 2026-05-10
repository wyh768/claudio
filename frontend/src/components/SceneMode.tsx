import { useState, useEffect } from 'react'
import { getScenes, addScene, deleteScene } from '../api/client'
import { usePlayerStore } from '../store/playerStore'

interface SceneItem {
  id: string
  name: string
  icon: string
  mood: string
  bpmRange: string
  keywords: string[]
  languages: string[]
  isPreset: boolean
}

export function SceneMode() {
  const [scenes, setScenes] = useState<SceneItem[]>([])
  const [newSceneName, setNewSceneName] = useState('')
  const [newSceneIcon, setNewSceneIcon] = useState('🎵')
  const [newSceneKeywords, setNewSceneKeywords] = useState('')
  const [loading, setLoading] = useState(false)
  const activeScene = usePlayerStore(s => s.activeScene)
  const setActiveScene = usePlayerStore(s => s.setActiveScene)
  const triggerSmartPlaylist = usePlayerStore(s => s.triggerSmartPlaylist)

  useEffect(() => {
    loadScenes()
  }, [])

  const loadScenes = async () => {
    try {
      const data = await getScenes()
      setScenes(data)
    } catch { /* ignore */ }
  }

  const handleActivateScene = (scene: SceneItem) => {
    setActiveScene(scene.id)
    triggerSmartPlaylist({
      scene: scene.id,
      keyword: scene.keywords.join(' '),
    })
  }

  const handleAddScene = async () => {
    if (!newSceneName.trim()) return
    setLoading(true)
    try {
      const keywords = newSceneKeywords.split(/[,，、]/).map(k => k.trim()).filter(Boolean)
      await addScene({
        name: newSceneName.trim(),
        icon: newSceneIcon,
        keywords,
        mood: 'unknown',
        bpmRange: '',
        languages: ['chinese'],
      })
      setNewSceneName('')
      setNewSceneKeywords('')
      await loadScenes()
    } catch { /* ignore */ }
    setLoading(false)
  }

  const handleDeleteScene = async (id: string) => {
    try {
      await deleteScene(id)
      await loadScenes()
      if (activeScene === id) setActiveScene('')
    } catch { /* ignore */ }
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="dashed-card-sm p-3 bg-zinc-900/30">
        <div className="flex items-center gap-2">
          <span className="label-tag text-orange-400/70">scene modes</span>
          <span className="font-terminal text-xs text-zinc-500">场景模式</span>
        </div>
      </div>

      {/* Scene Grid */}
      <div className="grid grid-cols-3 gap-2">
        {scenes.map(scene => (
          <button
            key={scene.id}
            onClick={() => handleActivateScene(scene)}
            className={`dashed-card-sm p-3 flex flex-col items-center gap-1 transition-all ${
              activeScene === scene.id
                ? 'bg-orange-500/15 border-orange-500/50 glow-orange'
                : 'bg-zinc-900/30 hover:bg-zinc-800/40'
            }`}
          >
            <span className="text-xl">{scene.icon}</span>
            <span className="font-terminal text-xs text-zinc-300 truncate w-full text-center">{scene.name}</span>
            {scene.bpmRange && (
              <span className="font-terminal text-[9px] text-zinc-600">{scene.bpmRange} BPM</span>
            )}
            {activeScene === scene.id && (
              <span className="font-terminal text-[9px] text-orange-400 glow-orange">● ACTIVE</span>
            )}
          </button>
        ))}
      </div>

      {/* Active Scene Info */}
      {activeScene && (() => {
        const active = scenes.find(s => s.id === activeScene)
        if (!active) return null
        return (
          <div className="dashed-card-sm p-3 bg-orange-500/10">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-terminal text-sm text-orange-300">{active.icon} {active.name}</span>
                <p className="font-terminal text-xs text-zinc-500 mt-1">
                  关键词：{active.keywords.join('、') || '无'}
                </p>
              </div>
              <button
                onClick={() => setActiveScene('')}
                className="font-terminal text-xs text-zinc-500 hover:text-zinc-300 px-2"
              >
                DEACTIVATE
              </button>
            </div>
          </div>
        )
      })()}

      {/* Add Custom Scene */}
      <div className="dashed-card-sm bg-zinc-900/30 p-3">
        <span className="label-tag text-green-400/70">add scene</span>
        <div className="space-y-2 mt-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={newSceneIcon}
              onChange={e => setNewSceneIcon(e.target.value)}
              className="w-12 text-center bg-zinc-900/80 border border-dashed border-zinc-700/50 text-white font-terminal text-sm px-1 py-1.5 hand-drawn-sm focus:border-green-500/50 focus:outline-none"
              placeholder="🎵"
            />
            <input
              type="text"
              value={newSceneName}
              onChange={e => setNewSceneName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddScene()}
              className="flex-1 bg-zinc-900/80 border border-dashed border-zinc-700/50 text-white font-terminal text-sm px-3 py-1.5 hand-drawn-sm focus:border-green-500/50 focus:outline-none placeholder:text-zinc-600"
              placeholder="场景名称"
            />
          </div>
          <input
            type="text"
            value={newSceneKeywords}
            onChange={e => setNewSceneKeywords(e.target.value)}
            className="w-full bg-zinc-900/80 border border-dashed border-zinc-700/50 text-white font-terminal text-sm px-3 py-1.5 hand-drawn-sm focus:border-green-500/50 focus:outline-none placeholder:text-zinc-600"
            placeholder="关键词（用、分隔）"
          />
          <button
            onClick={handleAddScene}
            disabled={loading}
            className="dashed-card-sm w-full py-1.5 text-green-400 font-terminal text-sm hover:bg-green-500/10 btn-pulse transition-colors disabled:opacity-50"
          >
            ADD SCENE
          </button>
        </div>
      </div>

      {/* Custom Scenes List */}
      {scenes.filter(s => !s.isPreset).length > 0 && (
        <div className="dashed-card-sm bg-zinc-900/30 p-3">
          <span className="label-tag text-zinc-400/70">custom scenes</span>
          <div className="space-y-1 mt-2">
            {scenes.filter(s => !s.isPreset).map(scene => (
              <div key={scene.id} className="flex items-center justify-between py-1">
                <span className="font-terminal text-xs text-zinc-300">
                  {scene.icon} {scene.name}
                </span>
                <button
                  onClick={() => handleDeleteScene(scene.id)}
                  className="font-terminal text-xs text-red-400/60 hover:text-red-400 px-2"
                >
                  DEL
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
