import { useState, useRef, useEffect, useCallback } from 'react'
import { usePlayerStore } from '../store/playerStore'

// SpeechRecognition types
interface SpeechRecognitionEvent {
  results: SpeechRecognitionResultList
}

interface SpeechRecognitionResultList {
  length: number
  item(index: number): SpeechRecognitionResult
  [index: number]: SpeechRecognitionResult
}

interface SpeechRecognitionResult {
  isFinal: boolean
  length: number
  item(index: number): SpeechRecognitionAlternative
  [index: number]: SpeechRecognitionAlternative
}

interface SpeechRecognitionAlternative {
  transcript: string
  confidence: number
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  start(): void
  stop(): void
  abort(): void
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance
  }
}

export function AgentChat() {
  const [input, setInput] = useState('')
  const [isListening, setIsListening] = useState(false)
  const [speechSupported, setSpeechSupported] = useState(false)
  const messages = usePlayerStore(s => s.messages)
  const isThinking = usePlayerStore(s => s.isThinking)
  const sendMessage = usePlayerStore(s => s.sendMessage)
  const playTTS = usePlayerStore(s => s.playTTS)
  const scrollRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)

  // Check speech recognition support
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    setSpeechSupported(!!SpeechRecognition)
  }, [])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isThinking])

  const handleSend = () => {
    if (!input.trim()) return
    sendMessage(input.trim())
    setInput('')
  }

  const toggleVoiceInput = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
      return
    }

    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = 'zh-CN'

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let transcript = ''
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript
      }
      setInput(transcript)

      // Auto-send if final result
      if (event.results[event.results.length - 1].isFinal) {
        if (transcript.trim()) {
          sendMessage(transcript.trim())
        }
        setInput('')
        setIsListening(false)
      }
    }

    recognition.onerror = () => {
      setIsListening(false)
    }

    recognition.onend = () => {
      setIsListening(false)
    }

    recognitionRef.current = recognition
    recognition.start()
    setIsListening(true)
  }, [isListening, sendMessage])

  return (
    <div className="dashed-card bg-zinc-900/30 flex flex-col h-[calc(100dvh-200px)]">
      {/* Header */}
      <div className="p-3 border-b border-dashed border-zinc-800/30 flex items-center gap-2 shrink-0">
        <span className="font-terminal text-xs text-green-400 glow-green">●</span>
        <span className="label-tag text-green-400/80">agent chat</span>
        {isListening && (
          <span className="font-terminal text-xs text-red-400 animate-pulse">● REC</span>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`p-2.5 max-w-[85%] ${
              msg.role === 'user'
                ? 'dashed-card-sm bg-orange-500/10 text-orange-200'
                : 'dashed-card-sm bg-green-500/5 text-zinc-300'
            }`}>
              <div className="flex items-center gap-2 mb-0.5">
                <p className="label-tag" style={{color: msg.role === 'user' ? 'rgba(249,115,22,0.6)' : 'rgba(34,197,94,0.6)'}}>
                  {msg.role === 'user' ? 'you' : 'claudio'}
                </p>
                {msg.role === 'agent' && (
                  <button
                    onClick={() => playTTS(msg.content)}
                    className="font-terminal text-[10px] text-zinc-500 hover:text-green-400 transition-colors"
                    title="播放语音"
                  >
                    🔊
                  </button>
                )}
              </div>
              <p className="text-sm leading-relaxed">{msg.content}</p>
              {msg.reason && (
                <p className="text-xs text-zinc-500/70 mt-1">— {msg.reason}</p>
              )}
            </div>
          </div>
        ))}
        {isThinking && (
          <div className="flex justify-start">
            <div className="dashed-card-sm p-2.5 bg-green-500/5">
              <span className="font-terminal text-xs text-green-400 cursor-blink">thinking</span>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-3 border-t border-dashed border-zinc-800/30 flex gap-2 shrink-0">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSend()}
          placeholder={isListening ? '正在听...' : '跟 Claudio 说点什么...'}
          className={`flex-1 bg-zinc-900/80 border border-dashed text-white font-terminal text-sm px-3 py-2 hand-drawn-sm focus:outline-none placeholder:text-zinc-600 ${
            isListening ? 'border-red-500/50' : 'border-zinc-700/50 focus:border-orange-500/50'
          }`}
        />
        <button
          onClick={handleSend}
          className="dashed-card-sm px-3 py-2 text-orange-400 font-terminal text-sm hover:bg-orange-500/10 btn-pulse transition-colors"
        >
          SEND
        </button>
        <button
          onClick={toggleVoiceInput}
          disabled={!speechSupported}
          className={`dashed-card-sm px-2.5 py-2 font-terminal text-sm transition-colors ${
            isListening
              ? 'text-red-400 border-red-400/40 animate-pulse'
              : speechSupported
            ? 'text-zinc-400 hover:text-green-400 hover:border-green-400/40'
            : 'text-zinc-700 cursor-not-allowed'
          }`}
          title={speechSupported ? (isListening ? '停止录音' : '语音输入') : '浏览器不支持语音识别'}
        >
          MIC
        </button>
      </div>
    </div>
  )
}