import React, { useEffect, useRef, useState } from 'react'
import { Bot, Loader2, Send, Sparkles, Trash2, User } from 'lucide-react'
import api, { getApiError } from '../services/api'
import { useToast } from '../context/ToastContext'
import { AiModeBadge, ConfirmModal, LoadingState } from '../components/UiBits'

const SUGGESTED_PROMPTS = [
  'How do I write a strong professional summary for a fresher?',
  'What projects should I build for a full-stack developer role?',
  'Give me a practical internship preparation checklist.',
  'Create an 8-week skill roadmap for Python and React.',
  'How can I improve my resume bullet points?',
]

function SimpleFormattedText({ text }) {
  const lines = (text || '').split('\n')
  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim()
        if (!trimmed) return <div key={i} className="h-1" />
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={i} className="pt-1 text-sm font-bold text-cv-text">
              {trimmed.slice(4)}
            </h4>
          )
        }
        if (trimmed.startsWith('> ')) {
          return (
            <blockquote
              key={i}
              className="rounded-r-lg border-l-2 border-cv-purple bg-white px-3 py-1.5 text-xs italic text-cv-text-secondary"
            >
              {trimmed.slice(2)}
            </blockquote>
          )
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cv-pink" />
              <span>{renderBold(trimmed.slice(2))}</span>
            </div>
          )
        }
        return <p key={i}>{renderBold(trimmed)}</p>
      })}
    </div>
  )
}

function renderBold(str) {
  const parts = str.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g)
  return parts.map((p, idx) => {
    if (p.startsWith('**') && p.endsWith('**')) {
      return <strong key={idx} className="font-semibold text-cv-text">{p.slice(2, -2)}</strong>
    }
    if (p.startsWith('`') && p.endsWith('`')) {
      return (
        <code key={idx} className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-cv-purple border border-cv-border">
          {p.slice(1, -1)}
        </code>
      )
    }
    if (p.startsWith('*') && p.endsWith('*') && p.length > 2) {
      return <em key={idx} className="text-cv-text-secondary">{p.slice(1, -1)}</em>
    }
    return <React.Fragment key={idx}>{p}</React.Fragment>
  })
}

export function AssistantPage() {
  const toast = useToast()
  const [messages, setMessages] = useState([])
  const [aiMode, setAiMode] = useState('demo')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [input, setInput] = useState('')
  const [useContext, setUseContext] = useState(true)
  const [clearOpen, setClearOpen] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    api
      .get('/assistant/messages')
      .then(({ data }) => {
        setMessages(data.messages || [])
        setAiMode(data.ai_mode || 'demo')
      })
      .catch((err) => toast.error(getApiError(err, 'Failed to load chat history.')))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim()
    if (!text || sending) return
    setInput('')
    setSending(true)

    const tempId = `temp-${Date.now()}`
    setMessages((prev) => [...prev, { id: tempId, role: 'user', content: text }])

    try {
      const { data } = await api.post('/assistant/chat', {
        message: text,
        use_resume_context: useContext,
      })
      setAiMode(data.ai_mode || aiMode)
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempId),
        data.user_message,
        data.assistant_message,
      ])
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId))
      toast.error(getApiError(err, 'Assistant could not respond right now.'))
    } finally {
      setSending(false)
    }
  }

  const handleClear = async () => {
    try {
      await api.delete('/assistant/messages')
      setMessages([])
      setClearOpen(false)
      toast.success('Conversation cleared.')
    } catch (err) {
      toast.error(getApiError(err, 'Could not clear conversation.'))
    }
  }

  if (loading) return <LoadingState message="Opening AI Career Assistant..." />

  return (
    <div className="flex h-[calc(100dvh-7.5rem)] min-h-[420px] flex-col gap-3 sm:h-[calc(100dvh-8.5rem)] sm:min-h-[520px] sm:gap-4 animate-fade-up">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex flex-wrap items-center gap-2 text-2xl font-extrabold text-cv-text">
            AI Career Assistant
            <AiModeBadge mode={aiMode} />
          </h2>
          <p className="text-xs text-cv-text-secondary">
            Ask about resume wording, projects, internships, technical skills, or learning roadmaps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-cv-border bg-white px-3 py-1.5 text-xs font-medium text-cv-text-secondary shadow-sm">
            <input
              type="checkbox"
              checked={useContext}
              onChange={(e) => setUseContext(e.target.checked)}
              className="accent-cv-purple"
            />
            Use resume context
          </label>
          {messages.length > 0 && (
            <button onClick={() => setClearOpen(true)} className="btn-secondary py-1.5 text-xs">
              <Trash2 className="h-3.5 w-3.5" />
              Clear Chat
            </button>
          )}
        </div>
      </div>

      {/* Chat Card */}
      <div className="card flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto bg-[#FCFBFF] p-4 sm:p-6">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="brand-gradient flex h-14 w-14 items-center justify-center rounded-2xl shadow-glow">
                <Bot className="h-7 w-7 text-white" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-cv-text">
                How can I help with your career today?
              </h3>
              <p className="mt-1 max-w-md text-xs text-cv-text-secondary">
                Choose a suggested question below or ask anything about resumes, skills, or career growth.
              </p>
              <div className="mt-6 flex max-w-2xl flex-wrap justify-center gap-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => sendMessage(prompt)}
                    className="rounded-xl border border-cv-border bg-white px-3.5 py-2 text-left text-xs font-medium text-cv-text-secondary shadow-sm transition hover:border-cv-purple/40 hover:bg-cv-secondary hover:text-cv-purple"
                  >
                    <Sparkles className="mr-1.5 inline h-3 w-3 text-cv-pink" />
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => {
              const isUser = m.role === 'user'
              return (
                <div
                  key={m.id}
                  className={`flex items-start gap-3 animate-fade-in ${isUser ? 'flex-row-reverse' : ''}`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      isUser
                        ? 'bg-cv-secondary text-cv-purple'
                        : 'brand-gradient text-white shadow-sm'
                    }`}
                  >
                    {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                  </div>
                  <div
                    className={`min-w-0 max-w-[90%] break-words rounded-2xl px-3.5 py-2.5 shadow-sm sm:max-w-[82%] sm:px-4 sm:py-3 ${
                      isUser
                        ? 'brand-gradient text-white'
                        : 'border border-cv-border bg-cv-bg text-cv-text-secondary'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap text-sm">{m.content}</p>
                    ) : (
                      <SimpleFormattedText text={m.content} />
                    )}
                  </div>
                </div>
              )
            })
          )}

          {sending && (
            <div className="flex items-start gap-3">
              <div className="brand-gradient flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white">
                <Bot className="h-4 w-4" />
              </div>
              <div className="flex items-center gap-2 rounded-2xl border border-cv-border bg-white px-4 py-3 text-xs text-cv-text-secondary shadow-sm">
                <Loader2 className="h-4 w-4 animate-spin text-cv-purple" />
                Thinking...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            sendMessage()
          }}
          className="border-t border-cv-border bg-white p-3 sm:p-4"
        >
          <div className="flex items-center gap-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about resume improvements, skills, projects, or interviews..."
              className="input-field flex-1"
              disabled={sending}
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="btn-primary h-[44px] w-[44px] shrink-0 px-0 sm:w-auto sm:px-4"
              aria-label="Send message"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </div>
        </form>
      </div>

      <ConfirmModal
        open={clearOpen}
        title="Clear chat history?"
        message="This will permanently delete all messages in your AI Career Assistant conversation."
        confirmLabel="Clear Chat"
        danger
        onConfirm={handleClear}
        onCancel={() => setClearOpen(false)}
      />
    </div>
  )
}
