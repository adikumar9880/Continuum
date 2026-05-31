import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Bot, User, AlertCircle, RotateCcw } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { sendChatMessage } from '../api/client'
import type { ChatContext, ChatMessage } from '../types'

interface Props {
  context: ChatContext
}

/** Renders assistant markdown with styled elements */
function MessageMarkdown({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        // Headings
        h1: ({ children }) => (
          <h1 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-primary)' }}>{children}</h1>
        ),
        h2: ({ children }) => (
          <h2 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-primary)' }}>{children}</h2>
        ),
        h3: ({ children }) => (
          <h3 style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem', color: 'var(--text-primary)' }}>{children}</h3>
        ),
        // Paragraph
        p: ({ children }) => (
          <p style={{ marginBottom: '0.5rem', lineHeight: '1.6' }}>{children}</p>
        ),
        // Bold
        strong: ({ children }) => (
          <strong style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{children}</strong>
        ),
        // Italic
        em: ({ children }) => (
          <em style={{ fontStyle: 'italic', color: 'var(--text-primary)' }}>{children}</em>
        ),
        // Unordered list
        ul: ({ children }) => (
          <ul style={{ paddingLeft: '1.2rem', marginBottom: '0.5rem', listStyleType: 'disc' }}>{children}</ul>
        ),
        // Ordered list
        ol: ({ children }) => (
          <ol style={{ paddingLeft: '1.2rem', marginBottom: '0.5rem', listStyleType: 'decimal' }}>{children}</ol>
        ),
        li: ({ children }) => (
          <li style={{ marginBottom: '0.2rem', lineHeight: '1.5' }}>{children}</li>
        ),
        // Horizontal rule
        hr: () => (
          <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '0.6rem 0' }} />
        ),
        // Inline code
        code: ({ children }) => (
          <code style={{
            backgroundColor: 'rgba(99,102,241,0.15)',
            borderRadius: '3px',
            padding: '0.1rem 0.3rem',
            fontSize: '0.8rem',
            fontFamily: 'monospace',
            color: '#a5b4fc',
          }}>{children}</code>
        ),
        // Block quote
        blockquote: ({ children }) => (
          <blockquote style={{
            borderLeft: '3px solid var(--accent-primary)',
            paddingLeft: '0.75rem',
            marginLeft: 0,
            marginBottom: '0.5rem',
            color: 'var(--text-muted)',
            fontStyle: 'italic',
          }}>{children}</blockquote>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  )
}

export default function ChatInterface({ context }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const initialized = useRef(false)

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true
    fetchAiResponse([])
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  async function fetchAiResponse(currentMessages: ChatMessage[]) {
    setIsLoading(true)
    setError(null)
    try {
      const payload = {
        messages: currentMessages.map(m => ({ role: m.role, content: m.content })),
        context,
      }
      const response = await sendChatMessage(payload)
      const assistantMsg: ChatMessage = {
        role: 'assistant',
        content: response.message,
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, assistantMsg])
    } catch {
      setError('Failed to get response from AI. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  async function handleSend() {
    const trimmed = input.trim()
    if (!trimmed || isLoading) return

    const userMsg: ChatMessage = {
      role: 'user',
      content: trimmed,
      timestamp: new Date(),
    }
    const updatedMessages = [...messages, userMsg]
    setMessages(updatedMessages)
    setInput('')

    await fetchAiResponse(updatedMessages)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  function formatTime(date: Date) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div
      className="rounded-2xl overflow-hidden flex flex-col"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-color)',
        height: '600px',
      }}
    >
      {/* Chat header */}
      <div
        className="px-5 py-4 flex items-center gap-3"
        style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-elevated)' }}
      >
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}
        >
          <Bot size={16} className="text-white" />
        </div>
        <div>
          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Continuum AI</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {context.user_category} · {context.result}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Online</span>
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4 chat-scroll">
        <AnimatePresence initial={false}>
          {messages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10, x: msg.role === 'user' ? 20 : -20 }}
              animate={{ opacity: 1, y: 0, x: 0 }}
              transition={{ duration: 0.25 }}
              className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {/* Avatar */}
              <div
                className="w-7 h-7 rounded-lg flex-shrink-0 flex items-center justify-center mt-1"
                style={{
                  background: msg.role === 'user'
                    ? 'linear-gradient(135deg, #1E1E2E, #2D2D40)'
                    : 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                  border: '1px solid var(--border-color)',
                }}
              >
                {msg.role === 'user'
                  ? <User size={13} style={{ color: 'var(--text-muted)' }} />
                  : <Bot size={13} className="text-white" />
                }
              </div>

              {/* Bubble */}
              <div className={`flex flex-col gap-1 max-w-[75%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className="px-4 py-3 rounded-2xl text-sm leading-relaxed"
                  style={msg.role === 'user'
                    ? {
                        background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                        color: '#fff',
                        borderBottomRightRadius: '4px',
                        whiteSpace: 'pre-wrap',
                      }
                    : {
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)',
                        borderBottomLeftRadius: '4px',
                      }
                  }
                >
                  {msg.role === 'assistant'
                    ? <MessageMarkdown content={msg.content} />
                    : msg.content
                  }
                </div>
                <span className="text-xs px-1" style={{ color: 'var(--text-muted)' }}>
                  {formatTime(msg.timestamp)}
                </span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Typing indicator */}
        <AnimatePresence>
          {isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="flex gap-3 items-start"
            >
              <div
                className="w-7 h-7 rounded-lg flex-shrink-0 flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}
              >
                <Bot size={13} className="text-white" />
              </div>
              <div
                className="px-4 py-3 rounded-2xl flex items-center gap-1.5"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-color)',
                  borderBottomLeftRadius: '4px',
                }}
              >
                {[0, 1, 2].map(i => (
                  <motion.div
                    key={i}
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: '#6366F1' }}
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error state */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm"
              style={{ backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#EF4444' }}
            >
              <AlertCircle size={16} />
              <span>{error}</span>
              <button
                onClick={() => fetchAiResponse(messages)}
                className="ml-auto flex items-center gap-1 text-xs underline"
              >
                <RotateCcw size={12} /> Retry
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* Input bar */}
      <div
        className="px-4 py-3 flex gap-3 items-end"
        style={{ borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-elevated)' }}
      >
        <textarea
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask a question…"
          rows={1}
          disabled={isLoading}
          className="flex-1 resize-none rounded-xl px-4 py-3 text-sm"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-primary)',
            outline: 'none',
            minHeight: '44px',
            maxHeight: '120px',
            lineHeight: '1.5',
            transition: 'border-color 0.2s',
          }}
          onFocus={e => { e.currentTarget.style.borderColor = 'var(--accent-primary)' }}
          onBlur={e => { e.currentTarget.style.borderColor = 'var(--border-color)' }}
          onInput={e => {
            const el = e.currentTarget
            el.style.height = 'auto'
            el.style.height = `${Math.min(el.scrollHeight, 120)}px`
          }}
        />

        <motion.button
          onClick={handleSend}
          disabled={isLoading || !input.trim()}
          className="w-11 h-11 rounded-xl flex items-center justify-center text-white flex-shrink-0"
          style={{
            background: input.trim() && !isLoading
              ? 'linear-gradient(135deg, #6366F1, #8B5CF6)'
              : 'var(--border-color)',
            transition: 'background 0.2s',
          }}
          whileHover={input.trim() && !isLoading ? { scale: 1.05 } : {}}
          whileTap={input.trim() && !isLoading ? { scale: 0.95 } : {}}
        >
          <Send size={16} />
        </motion.button>
      </div>
    </div>
  )
}
