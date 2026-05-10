import { useState, useEffect } from 'react'
import { getPreferences, updatePreferences } from '../api/client'

interface Preferences {
  favoriteArtists: string[]
  dislikedArtists: string[]
  favoriteGenres: string[]
  dislikedGenres: string[]
  preferredBPM: Record<string, string>
  scenePreferences: Record<string, string[]>
  languagePreference: Record<string, boolean>
  liked: { songId: string; name: string; artist: string }[]
  disliked: { songId: string; name: string; artist: string }[]
}

const defaultPrefs: Preferences = {
  favoriteArtists: [],
  dislikedArtists: [],
  favoriteGenres: [],
  dislikedGenres: [],
  preferredBPM: { morning: '', study: '', night: '' },
  scenePreferences: { study: [], sleep: [], exercise: [], commute: [], relax: [] },
  languagePreference: { chinese: true, english: true, japanese: false, korean: false },
  liked: [],
  disliked: [],
}

export function SettingsPanel() {
  const [prefs, setPrefs] = useState<Preferences>(defaultPrefs)
  const [newArtist, setNewArtist] = useState('')
  const [newGenre, setNewGenre] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getPreferences()
      .then(data => {
        // Merge with defaults to handle missing fields from server
        setPrefs({
          ...defaultPrefs,
          ...data,
          preferredBPM: { ...defaultPrefs.preferredBPM, ...(data.preferredBPM || {}) },
          scenePreferences: { ...defaultPrefs.scenePreferences, ...(data.scenePreferences || {}) },
          languagePreference: { ...defaultPrefs.languagePreference, ...(data.languagePreference || {}) },
        })
      })
      .catch(() => {})
  }, [])

  const handleSave = async (updates: Partial<Preferences>) => {
    setSaving(true)
    try {
      const result = await updatePreferences(updates)
      setPrefs(result)
    } catch {
      // silently fail
    } finally {
      setSaving(false)
    }
  }

  const addFavoriteArtist = () => {
    if (!newArtist.trim()) return
    const updated = [...prefs.favoriteArtists, newArtist.trim()]
    setPrefs(p => ({ ...p, favoriteArtists: updated }))
    handleSave({ favoriteArtists: updated })
    setNewArtist('')
  }

  const removeFavoriteArtist = (artist: string) => {
    const updated = prefs.favoriteArtists.filter(a => a !== artist)
    setPrefs(p => ({ ...p, favoriteArtists: updated }))
    handleSave({ favoriteArtists: updated })
  }

  const addFavoriteGenre = () => {
    if (!newGenre.trim()) return
    const updated = [...prefs.favoriteGenres, newGenre.trim()]
    setPrefs(p => ({ ...p, favoriteGenres: updated }))
    handleSave({ favoriteGenres: updated })
    setNewGenre('')
  }

  const removeFavoriteGenre = (genre: string) => {
    const updated = prefs.favoriteGenres.filter(g => g !== genre)
    setPrefs(p => ({ ...p, favoriteGenres: updated }))
    handleSave({ favoriteGenres: updated })
  }

  const toggleLanguage = (lang: string) => {
    const updated = { ...prefs.languagePreference, [lang]: !prefs.languagePreference[lang] }
    setPrefs(p => ({ ...p, languagePreference: updated }))
    handleSave({ languagePreference: updated })
  }

  const updateBPM = (scene: string, value: string) => {
    const updated = { ...prefs.preferredBPM, [scene]: value }
    setPrefs(p => ({ ...p, preferredBPM: updated }))
    handleSave({ preferredBPM: updated })
  }

  const updateSceneKeyword = (scene: string, value: string) => {
    const keywords = value.split(/[,，、]/).map(k => k.trim()).filter(Boolean)
    const updated = { ...prefs.scenePreferences, [scene]: keywords }
    setPrefs(p => ({ ...p, scenePreferences: updated }))
    handleSave({ scenePreferences: updated })
  }

  const langLabels: Record<string, string> = {
    chinese: '中文',
    english: 'English',
    japanese: '日本語',
    korean: '한국어',
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="dashed-card-sm p-3 bg-zinc-900/30">
        <div className="flex items-center gap-2">
          <span className="label-tag text-yellow-400/70">preferences</span>
          {saving && <span className="font-terminal text-xs text-green-400">saving...</span>}
        </div>
      </div>

      {/* Favorite Artists */}
      <div className="dashed-card-sm bg-zinc-900/30 p-3">
        <span className="label-tag text-green-400/70">favorite artists</span>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {prefs.favoriteArtists.map(artist => (
            <span key={artist} className="font-terminal text-xs px-2 py-1 dashed-card-sm bg-green-500/10 text-green-300 flex items-center gap-1">
              {artist}
              <button onClick={() => removeFavoriteArtist(artist)} className="text-red-400/60 hover:text-red-400 ml-1">✕</button>
            </span>
          ))}
          {prefs.favoriteArtists.length === 0 && (
            <span className="font-terminal text-xs text-zinc-600">暂无，添加你喜欢的歌手</span>
          )}
        </div>
        <div className="flex gap-2 mt-2">
          <input
            type="text"
            value={newArtist}
            onChange={e => setNewArtist(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addFavoriteArtist()}
            placeholder="输入歌手名"
            className="flex-1 bg-zinc-900/80 border border-dashed border-zinc-700/50 text-white font-terminal text-sm px-3 py-1.5 hand-drawn-sm focus:border-green-500/50 focus:outline-none placeholder:text-zinc-600"
          />
          <button onClick={addFavoriteArtist} className="dashed-card-sm px-3 py-1.5 text-green-400 font-terminal text-sm hover:bg-green-500/10 btn-pulse transition-colors">
            ADD
          </button>
        </div>
      </div>

      {/* Favorite Genres */}
      <div className="dashed-card-sm bg-zinc-900/30 p-3">
        <span className="label-tag text-orange-400/70">favorite genres</span>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {prefs.favoriteGenres.map(genre => (
            <span key={genre} className="font-terminal text-xs px-2 py-1 dashed-card-sm bg-orange-500/10 text-orange-300 flex items-center gap-1">
              {genre}
              <button onClick={() => removeFavoriteGenre(genre)} className="text-red-400/60 hover:text-red-400 ml-1">✕</button>
            </span>
          ))}
          {prefs.favoriteGenres.length === 0 && (
            <span className="font-terminal text-xs text-zinc-600">暂无，添加你喜欢的风格</span>
          )}
        </div>
        <div className="flex gap-2 mt-2">
          <input
            type="text"
            value={newGenre}
            onChange={e => setNewGenre(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addFavoriteGenre()}
            placeholder="输入风格（如：电子、民谣、古典）"
            className="flex-1 bg-zinc-900/80 border border-dashed border-zinc-700/50 text-white font-terminal text-sm px-3 py-1.5 hand-drawn-sm focus:border-orange-500/50 focus:outline-none placeholder:text-zinc-600"
          />
          <button onClick={addFavoriteGenre} className="dashed-card-sm px-3 py-1.5 text-orange-400 font-terminal text-sm hover:bg-orange-500/10 btn-pulse transition-colors">
            ADD
          </button>
        </div>
      </div>

      {/* Language Preference */}
      <div className="dashed-card-sm bg-zinc-900/30 p-3">
        <span className="label-tag text-yellow-400/70">language</span>
        <div className="flex flex-wrap gap-2 mt-2">
          {Object.entries(prefs.languagePreference).map(([lang, enabled]) => (
            <button
              key={lang}
              onClick={() => toggleLanguage(lang)}
              className={`font-terminal text-xs px-3 py-1.5 dashed-card-sm transition-colors ${
                enabled ? 'bg-yellow-500/15 text-yellow-300 border-yellow-500/40' : 'bg-zinc-900/40 text-zinc-500 border-zinc-700/30'
              }`}
            >
              {enabled ? '● ' : '○ '}{langLabels[lang] || lang}
            </button>
          ))}
        </div>
      </div>

      {/* BPM Preference */}
      <div className="dashed-card-sm bg-zinc-900/30 p-3">
        <span className="label-tag text-green-400/70">bpm preference</span>
        <div className="space-y-2 mt-2">
          {Object.entries(prefs.preferredBPM).map(([scene, value]) => (
            <div key={scene} className="flex items-center gap-2">
              <span className="font-terminal text-xs text-zinc-400 w-16">{scene}</span>
              <input
                type="text"
                value={value}
                onChange={e => updateBPM(scene, e.target.value)}
                placeholder="如：90-120"
                className="flex-1 bg-zinc-900/80 border border-dashed border-zinc-700/50 text-white font-terminal text-sm px-2 py-1 hand-drawn-sm focus:border-green-500/50 focus:outline-none placeholder:text-zinc-600"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Scene Keywords */}
      <div className="dashed-card-sm bg-zinc-900/30 p-3">
        <span className="label-tag text-orange-400/70">scene keywords</span>
        <div className="space-y-2 mt-2">
          {Object.entries(prefs.scenePreferences).map(([scene, keywords]) => (
            <div key={scene} className="flex items-center gap-2">
              <span className="font-terminal text-xs text-zinc-400 w-16">{scene}</span>
              <input
                type="text"
                value={keywords.join('、')}
                onChange={e => updateSceneKeyword(scene, e.target.value)}
                placeholder="用、分隔关键词"
                className="flex-1 bg-zinc-900/80 border border-dashed border-zinc-700/50 text-white font-terminal text-sm px-2 py-1 hand-drawn-sm focus:border-orange-500/50 focus:outline-none placeholder:text-zinc-600"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Liked / Disliked Summary */}
      <div className="dashed-card-sm bg-zinc-900/30 p-3">
        <div className="flex items-center gap-4">
          <div>
            <span className="label-tag text-green-400/70">liked</span>
            <span className="font-terminal text-sm text-zinc-300 ml-1">{prefs.liked.length}</span>
          </div>
          <div>
            <span className="label-tag text-red-400/70">disliked</span>
            <span className="font-terminal text-sm text-zinc-300 ml-1">{prefs.disliked.length}</span>
          </div>
        </div>
        {prefs.liked.length > 0 && (
          <div className="mt-2 space-y-1">
            {prefs.liked.slice(-5).map(entry => (
              <p key={entry.songId} className="font-terminal text-xs text-zinc-500 truncate">
                ♡ {entry.name} — {entry.artist}
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Version */}
      <div className="text-center py-2">
        <p className="font-terminal text-xs text-zinc-600">CLAUDIO v0.4 // phase 3</p>
      </div>
    </div>
  )
}
