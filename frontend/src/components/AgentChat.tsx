import { useState, useRef, useEffect } from 'react'
import { usePlayerStore } from '../store/playerStore'

export function AgentChat() {
  const [input, setInput] = useState('')
  const messages = usePlayerStore(s => s.messages)
  const isThinking = usePlayerStore(s => s.isThinking)
  const sendMessage = usePlayerStore(s => s.sendMessage)
  const scrollRef = useRef<HTMLDivElement>(null)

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

  return (
    <div className="dashed-card bg-zinc-900/30">
      {/* Header */}
      <div className="p-3 border-b border-dashed border-zinc-800/30 flex items-center gap-2">
        <span className="font-terminal text-xs text-green-400 glow-green">●</span>
        <span className="label-tag text-green-400/80">agent chat</span>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="h-48 overflow-y-auto p-3 space-y-2.5">
        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`p-2.5 max-w-[85%] ${
              msg.role === 'user'
                ? 'dashed-card-sm bg-orange-500/10 text-orange-200'
                : 'dashed-card-sm bg-green-500/5 text-zinc-300'
            }`}>
              <p className="label-tag mb-0.5" style={{color: msg.role === 'user' ? 'rgba(249,115,22,0.6)' : 'rgba(34,197,94,0.6)'}}>
                {msg.role === 'user' ? 'you' : 'claudio'}
              </p>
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
      <div className="p-3 border-t border-dashed border-zinc-800/30 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSend()}
          placeholder="跟 Claudio 说点什么..."
          className="flex-1 bg-zinc-900/80 border border-dashed border-zinc-700/50 text-white font-terminal text-sm px-3 py-2 hand-drawn-sm focus:border-orange-500/50 focus:outline-none placeholder:text-zinc-600"
        />
        <button
          onClick={handleSend}
          className="dashed-card-sm px-3 py-2 text-orange-400 font-terminal text-sm hover:bg-orange-500/10 btn-pulse transition-colors"
        >
          SEND
        </button>
        <button
          className="dashed-card-sm px-2.5 py-2 text-zinc-400 font-terminal text-sm hover:text-green-400 hover:border-green-400/40 transition-colors"
          title="语音输入（暂未实现）"
        >
          MIC
        </button>
      </div>
    </div>
  )
}