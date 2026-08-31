import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { api, ApiError } from '../api/client'
import type { ApiSessionEventOut } from '../api/types'
import { PaperclipIcon, RefreshIcon, SendIcon, SparkleIcon } from './icons'
import { AttachFileMenu } from './AttachFileMenu'
import { QuantumWaveVisualizer } from './QuantumWaveVisualizer'

const MIN_THINKING_MS = 2000
const QUESTION_LIST_ITEM = /^\d+[.)]\s+/

// The copilot often asks several clarifying questions in one message as a
// numbered list. Detecting that shape lets the UI split each question onto
// its own line and offer an inline answer field per question, instead of
// leaving the user to parse a wall of text and free-type a reply.
function extractQuestions(text: string): { intro: string; questions: string[] } | null {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const clean = (line: string) => line.replace(QUESTION_LIST_ITEM, '').replace(/\*\*/g, '').trim()
  const numbered = lines.filter((line) => QUESTION_LIST_ITEM.test(line))

  if (numbered.length >= 2) {
    // A question line often adds a clarifying sentence after the "?" (e.g.
    // "...criteria for each? If you have a rubric, paste it.") — requiring
    // the "?" at the very end would drop exactly those items, so it's
    // enough for the line to contain one anywhere.
    const questions = numbered.map(clean).filter((line) => line.includes('?'))
    if (questions.length < 2) return null
    const intro = lines
      .filter((line) => !QUESTION_LIST_ITEM.test(line))
      .map((line) => line.replace(/\*\*/g, ''))
      .join(' ')
    return { intro, questions }
  }

  if (lines.length === 1 && lines[0].length < 300 && lines[0].includes('?')) {
    return { intro: '', questions: [clean(lines[0])] }
  }

  return null
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function draftAction(event: any): string | undefined {
  return event.action ?? (typeof event.name === 'string' && event.name.startsWith('propose_') ? event.name : undefined)
}

function isDraftEvent(event: ApiSessionEventOut): boolean {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return event.kind === 'draft' || event.type === 'draft' || !!draftAction(event as any)
}

const BOLD_RUN = /(\*\*[^*]+\*\*)/g

// Renders one line of chat text with **bold** runs turned into real bold,
// larger text. A line that opens with a bold run reads as a section heading
// (e.g. "**Package drafted:**") rather than an inline label like
// "- **Name:** ..." — those get a break before them so headings don't run
// straight into whatever the previous line was.
// A short line ending in ":" (e.g. "How to work:") reads as a section header
// even without **markdown** around it — common in hand-written instructions/
// system prompts, as opposed to the copilot's own replies which are always
// authored with real **bold** markup. Opt-in only (`colonHeadings`) so the
// live chat's own bold detection is untouched.
const COLON_HEADING = /^[A-Za-z][^:]{0,58}:$/
// A "- " bullet line with no hanging indent has its wrapped continuation
// lines fall back to the far-left edge instead of lining up under the first
// word — on a wide pane (like the instructions preview) a whole paragraph of
// these reads as one dense, flush-left block instead of a list. Indenting
// past the marker fixes that regardless of how many lines a bullet wraps to.
const BULLET_LINE = /^([-*]\s+)/
// A bullet like `- "agent-onboarding" whenever...` uses the leading quoted
// word as a label for the item — bold it (but at normal size, unlike a
// heading, since it's still just the start of a regular list line).
const LEADING_QUOTE = /^"[^"]+"/

function renderInlineBold(text: string, keyPrefix: string) {
  const parts = text.split(BOLD_RUN).filter((part) => part.length > 0)
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={`${keyPrefix}-${i}`} className="builder-chat-bold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={`${keyPrefix}-${i}`}>{part}</span>
    ),
  )
}

export function renderChatLine(line: string, key: number, opts?: { colonHeadings?: boolean }) {
  const trimmed = line.trim()
  const isBoldHeading = trimmed.startsWith('**')
  const isColonHeading = !!opts?.colonHeadings && !isBoldHeading && !trimmed.startsWith('-') && COLON_HEADING.test(trimmed)
  const isHeading = isBoldHeading || isColonHeading
  const bulletMatch = !isHeading ? line.match(BULLET_LINE) : null
  const isBullet = !!bulletMatch
  const className = isHeading
    ? 'builder-chat-line builder-chat-line-heading'
    : isBullet
      ? 'builder-chat-line builder-chat-line-bullet'
      : 'builder-chat-line'

  if (isColonHeading) {
    return (
      <div key={key} className={className}>
        <strong className="builder-chat-bold">{line}</strong>
      </div>
    )
  }

  const afterMarker = bulletMatch ? line.slice(bulletMatch[0].length) : line
  const quoteMatch = afterMarker.match(LEADING_QUOTE)

  return (
    <div key={key} className={className}>
      {bulletMatch?.[0]}
      {quoteMatch ? (
        <>
          <strong className="builder-chat-quote">{quoteMatch[0]}</strong>
          {renderInlineBold(afterMarker.slice(quoteMatch[0].length), 'q')}
        </>
      ) : (
        renderInlineBold(afterMarker, 'l')
      )}
    </div>
  )
}

// Lets a page point this panel at a different session family (e.g. a real
// agent-run session for "chat with this agent") instead of the drafting
// copilot — same UI, different backend underneath.
export interface CopilotSessionApi {
  createSession: () => Promise<{ id: string; status?: string }>
  streamSession: (
    sessionId: string,
    messageToSend: string | null,
    callbacks: {
      onEvent: (event: ApiSessionEventOut) => void
      onDraft?: (event: ApiSessionEventOut) => void
      signal?: AbortSignal
    },
  ) => Promise<void>
}

export interface CopilotChatPanelProps {
  title?: string
  hint: string
  placeholder: string
  emptyHint: string
  draftBubbleText: string
  getContext?: () => string | null
  // Defaults to api.copilot — pass a different implementation (e.g. wrapping
  // api.sessions) to reuse this same chat UI against a real agent session.
  sessionApi?: CopilotSessionApi
  // AttachFileMenu scope for whichever session family is in use. Defaults to
  // 'copilot' to match the default sessionApi.
  attachScope?: 'session' | 'copilot'
  // `action` is the drafting tool the copilot called (e.g. "propose_agent_package",
  // "propose_skill") — a page that can receive more than one kind of draft
  // (the agent builder's canvas can also get a standalone capability draft)
  // needs it to tell the shapes apart.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onDraft?: (input: any, action?: string) => void
  // Fires the first time the copilot responds in a conversation — lets the
  // caller warn before closing a page that would silently lose that reply.
  onActivity?: () => void
  renderExtraToolUse?: (event: ApiSessionEventOut, index: number) => ReactNode | null
  // Lets a page override how a specific draft renders (e.g. a distinct card
  // for a drafted capability instead of the generic "Drafted" bubble). Return
  // null to fall back to the default bubble for that event.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  renderDraft?: (input: any, action: string | undefined, index: number) => ReactNode | null
  // Fires whenever the active copilot session changes (initial creation, or
  // "New conversation") — lets a page that shows "recent sessions" surface
  // the drafting conversation too, not just agent-run sessions.
  onSessionReady?: (sessionId: string) => void
}

export function CopilotChatPanel({
  title = 'Agent copilot',
  hint,
  placeholder,
  emptyHint,
  draftBubbleText,
  getContext,
  sessionApi,
  attachScope = 'copilot',
  onDraft,
  onActivity,
  renderExtraToolUse,
  renderDraft,
  onSessionReady,
}: CopilotChatPanelProps) {
  const client = sessionApi ?? api.copilot
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [events, setEvents] = useState<ApiSessionEventOut[]>([])
  const [input, setInput] = useState('')
  const [pendingUploads, setPendingUploads] = useState<string[]>([])
  const [sending, setSending] = useState(false)
  const [showThinking, setShowThinking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [answerDraft, setAnswerDraft] = useState<Record<number, string>>({})
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    client
      .createSession()
      .then((session) => {
        if (!cancelled) setSessionId(session.id)
      })
      .catch(() => {
        if (!cancelled) setError('Copilot is unavailable right now.')
      })
    return () => {
      cancelled = true
    }
    // Deliberately mount-only: `client` is expected to be stable for a given
    // panel instance, and re-running this on identity change would spawn a
    // fresh session every render for callers that pass an inline object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [events, showThinking])

  useEffect(() => {
    if (sessionId) onSessionReady?.(sessionId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId])

  function handleNewConversation() {
    client.createSession().then((session) => {
      setSessionId(session.id)
      setEvents([])
      setInput('')
      setPendingUploads([])
      setError(null)
      setAnswerDraft({})
    })
  }

  async function sendText(fullText: string) {
    if (!fullText || !sessionId || sending) return

    // Immediately echo the user message in the chat log
    setEvents((prev) => [
      ...prev,
      {
        id: `usr-${Date.now()}`,
        type: 'message',
        role: 'user',
        kind: 'text',
        text: fullText,
      },
    ])

    setSending(true)
    setShowThinking(true)
    setError(null)
    const startedAt = Date.now()

    const context = getContext?.()
    const outgoing = context ? `${context}\n\n${fullText}` : fullText

    try {
      await client.streamSession(sessionId, outgoing, {
        onEvent: (evt) => {
          setEvents((prev) => {
            if (evt.id && prev.some((e) => e.id === evt.id)) return prev
            return [...prev, evt]
          })
          if (evt.role && evt.role !== 'user') onActivity?.()
        },
        onDraft: (draftEvt) => {
          if (draftEvt.input) {
            onDraft?.(draftEvt.input, draftAction(draftEvt))
          }
        },
      })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to reach the copilot.')
    } finally {
      setSending(false)
      const remaining = Math.max(0, MIN_THINKING_MS - (Date.now() - startedAt))
      setTimeout(() => setShowThinking(false), remaining)
    }
  }

  async function send() {
    const prefix = pendingUploads.map((name) => `Uploaded: ${name}`).join('\n')
    const body = input.trim()
    const fullText = prefix && body ? `${prefix}\n${body}` : prefix || body
    if (!fullText) return
    setInput('')
    setPendingUploads([])
    await sendText(fullText)
  }

  async function sendAnswers(questions: string[], answers: Record<number, string>) {
    const parts = questions.map((q, i) => `Q: ${q}\nA: ${answers[i]?.trim() || '(no answer — use your best judgement)'}`)
    setAnswerDraft({})
    await sendText(parts.join('\n\n'))
  }

  const mascotState = showThinking ? 'thinking' : input.trim().length > 0 ? 'typing' : 'speaking'

  return (
    <aside className="panel builder-copilot">
      <div className="panel-header builder-copilot-header">
        <div className="card-title-group" style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8 }}>
          {events.length > 0 ? (
            <span className="builder-copilot-mascot-mini">
              <img key={mascotState} src={`/mascot/${mascotState}.gif`} alt="" />
            </span>
          ) : (
            <span className="icon-chip icon-chip-sm">
              <SparkleIcon />
            </span>
          )}
          <h2>{title}</h2>
          {(sending || showThinking) && <QuantumWaveVisualizer size="sm" accent="indigo" bars={4} />}
        </div>
        <button
          type="button"
          className="link-btn"
          onClick={handleNewConversation}
          title="Start fresh conversation"
          style={{ padding: 4, display: 'flex', alignItems: 'center' }}
        >
          <RefreshIcon size="xs" />
        </button>
      </div>

      {events.length === 0 && (
        <div className="builder-copilot-mascot">
          <div className="builder-copilot-mascot-pod">
            <img key={mascotState} src={`/mascot/${mascotState}.gif`} alt="" />
          </div>
        </div>
      )}

      <p className="builder-copilot-hint">{hint}</p>

      <div className="builder-copilot-messages" ref={listRef}>
        {events.length === 0 && !error && <div className="builder-copilot-empty">{emptyHint}</div>}
        {events.map((event, index) => {
          if (isDraftEvent(event)) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const custom = renderDraft?.((event as any).input, draftAction(event as any), index)
            if (custom) return custom
            return (
              <div
                key={index}
                className="builder-chat-bubble assistant"
                style={{
                  background: 'rgba(56, 189, 248, 0.1)',
                  border: '1px solid rgba(56, 189, 248, 0.25)',
                  fontSize: 12.5,
                  lineHeight: 1.4,
                }}
              >
                ✨ <strong>Drafted & Auto-filled</strong> — {draftBubbleText}
              </div>
            )
          }

          const extra = renderExtraToolUse?.(event, index)
          if (extra) return extra

          if (event.kind === 'message' || event.kind === 'text' || event.type === 'message') {
            if (!event.text) return null
            const isUser = event.role === 'user'
            const questionSet = !isUser ? extractQuestions(event.text) : null

            if (questionSet) {
              const isActive = !sending && !showThinking && index === events.length - 1
              return (
                <div key={index} className="builder-copilot-question-block">
                  <div className="builder-copilot-question-card">
                    <div className="builder-copilot-question-badge">
                      <SparkleIcon size="xs" /> Needs your input
                    </div>
                    {questionSet.intro && <p className="builder-copilot-question-intro">{questionSet.intro}</p>}
                    <ol className="builder-copilot-question-list">
                      {questionSet.questions.map((q, i) => (
                        <li key={i} className="builder-copilot-question-line">
                          {q}
                        </li>
                      ))}
                    </ol>
                  </div>
                  {isActive && (
                    <div className="builder-copilot-answer-composer">
                      {questionSet.questions.map((q, i) => (
                        <div key={i} className="builder-copilot-answer-row">
                          <label className="builder-copilot-answer-label">{i + 1}</label>
                          <input
                            className="text-input"
                            placeholder={`Your answer to: ${q}`}
                            value={answerDraft[i] ?? ''}
                            onChange={(e) => setAnswerDraft((prev) => ({ ...prev, [i]: e.target.value }))}
                          />
                        </div>
                      ))}
                      <button
                        type="button"
                        className="btn btn-primary builder-answer-send-btn"
                        disabled={questionSet.questions.every((_, i) => !answerDraft[i]?.trim())}
                        onClick={() => sendAnswers(questionSet.questions, answerDraft)}
                      >
                        Send answers
                      </button>
                    </div>
                  )}
                </div>
              )
            }

            return (
              <div key={index} className={`builder-chat-bubble ${isUser ? 'user' : 'assistant'}`}>
                {event.text.split('\n').map((line, i) => renderChatLine(line, i))}
              </div>
            )
          }
          if (event.kind === 'tool_result' && event.text) {
            return (
              <details key={index} className="builder-chat-bubble assistant" style={{ fontSize: 11.5, opacity: 0.85 }}>
                <summary style={{ cursor: 'pointer' }}>{event.is_error ? 'Tool error' : 'Tool result'}</summary>
                <pre style={{ whiteSpace: 'pre-wrap', margin: '4px 0 0' }}>{event.text}</pre>
              </details>
            )
          }
          return null
        })}
        {showThinking && (
          <div className="builder-chat-bubble assistant builder-chat-thinking">
            <QuantumWaveVisualizer size="sm" accent="indigo" bars={4} />
            <span>Analyzing intent & drafting…</span>
          </div>
        )}
      </div>

      {error && <p className="field-error">{error}</p>}

      {pendingUploads.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '4px 8px 6px' }}>
          {pendingUploads.map((name, i) => (
            <span
              key={`${name}-${i}`}
              className="badge badge-accent"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, padding: '2px 8px' }}
            >
              <PaperclipIcon size="xs" />
              <span>{name}</span>
            </span>
          ))}
        </div>
      )}

      <form
        className="builder-copilot-input-row"
        onSubmit={(event) => {
          event.preventDefault()
          send()
        }}
      >
        {sessionId && (
          <AttachFileMenu
            scope={attachScope}
            resolveSessionId={async () => sessionId}
            onAttached={(_res, filename) => setPendingUploads((prev) => [...prev, filename])}
            disabled={!sessionId || sending || showThinking}
          />
        )}
        <input
          className="text-input"
          placeholder={placeholder}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          disabled={!sessionId || showThinking}
        />
        <button
          type="submit"
          className="btn btn-primary builder-send-btn"
          disabled={!sessionId || sending || showThinking || (!input.trim() && pendingUploads.length === 0)}
          aria-label="Send"
        >
          <SendIcon />
        </button>
      </form>
    </aside>
  )
}
