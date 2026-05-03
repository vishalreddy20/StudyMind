import { useRef, useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'

/**
 * ChatWindow — the main conversation interface.
 * Handles message rendering, markdown, source pills, loading dots, and input.
 */
export default function ChatWindow({ messages, onSend, loading, activeDoc, onClear }) {
  const [input, setInput]   = useState('')
  const [dragging, setDrag] = useState(false)
  const messagesRef         = useRef(null)
  const bottomRef           = useRef(null)
  const textareaRef         = useRef(null)
  const shouldStickToBottom = useRef(true)

  const updateStickiness = () => {
    const node = messagesRef.current
    if (!node) return
    const distanceFromBottom = node.scrollHeight - node.scrollTop - node.clientHeight
    shouldStickToBottom.current = distanceFromBottom < 120
  }

  // Auto-scroll only while the user is already reading near the newest message.
  useEffect(() => {
    if (shouldStickToBottom.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }, [messages, loading])

  const handleSend = () => {
    const q = input.trim()
    if (!q || loading) return
    shouldStickToBottom.current = true
    onSend(q)
    setInput('')
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  // Auto-grow textarea
  const handleInput = (e) => {
    setInput(e.target.value)
    e.target.style.height = 'auto'
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
  }

  return (
    <div className="chat-shell" style={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0, overflow: 'visible' }}>

      {/* ── Header ─────────────────────────────────────────── */}
      <div style={{
        minWidth:      0,
        display:       'flex',
        alignItems:    'center',
        justifyContent: 'space-between',
        padding:       '14px 24px',
        borderBottom:  '1px solid var(--border)',
        background:    'var(--bg-secondary)',
        flexShrink:    0,
      }}>
        <div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width:        '8px',
            height:       '8px',
            borderRadius: '50%',
            background:   activeDoc ? 'var(--accent)' : 'var(--success)',
            boxShadow:    `0 0 6px ${activeDoc ? 'var(--accent-glow)' : 'rgba(74,175,124,0.4)'}`,
          }} />
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {activeDoc
              ? <>Focused on <strong style={{ color: 'var(--accent)' }}>{activeDoc}</strong></>
              : 'Searching all uploaded documents'}
          </span>
        </div>
        <button
          id="clear-chat-btn"
          onClick={onClear}
          style={{
            fontSize:     '11px',
            color:        'var(--text-muted)',
            fontFamily:   'var(--font-mono)',
            padding:      '4px 10px',
            border:       '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--border-focus)'; e.currentTarget.style.color = 'var(--text-secondary)' }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-muted)' }}
        >
          Clear
        </button>
      </div>

      {/* ── Messages ───────────────────────────────────────── */}
      <div
        ref={messagesRef}
        onScroll={updateStickiness}
        style={{
        flex:          '0 0 auto',
        minHeight:     '240px',
        overflowY:     'visible',
        overscrollBehavior: 'auto',
        scrollBehavior: 'smooth',
        padding:       '28px 28px 28px',
        display:       'flex',
        flexDirection: 'column',
        gap:           '18px',
      }}>
        {messages.map((msg, i) => (
          <div
            key={i}
            className="fade-in"
            style={{
              display:        'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
            }}
          >
            {/* Avatar */}
            {msg.role === 'assistant' && (
              <div style={{
                width:        '30px',
                height:       '30px',
                borderRadius: '50%',
                background:   'linear-gradient(135deg, var(--accent-dim), var(--bg-card))',
                border:       '1px solid var(--border)',
                display:      'flex',
                alignItems:   'center',
                justifyContent: 'center',
                fontSize:     '12px',
                fontFamily:   'var(--font-mono)',
                color:        'var(--accent)',
                flexShrink:   0,
                marginRight:  '10px',
                marginTop:    '2px',
              }}>L</div>
            )}

            <div style={{
              maxWidth:     msg.role === 'assistant' ? 'min(860px, 88%)' : 'min(680px, 78%)',
              minWidth:     0,
              background:   msg.role === 'user' ? 'var(--accent-dim)' : 'var(--bg-card)',
              border:       `1px solid ${msg.role === 'user' ? 'rgba(232,161,64,0.25)' : 'var(--border)'}`,
              borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '4px 16px 16px 16px',
              padding:      '12px 16px',
              fontSize:     '14px',
              lineHeight:   '1.7',
              color:        'var(--text-primary)',
              boxShadow:    'var(--shadow-sm)',
              overflowWrap:  'anywhere',
            }}>
              <div className="md-content">
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              </div>

              {/* Source pills */}
              {msg.sources && msg.sources.length > 0 && (
                <div style={{
                  marginTop:  '10px',
                  paddingTop: '10px',
                  borderTop:  '1px solid var(--border)',
                  display:    'flex',
                  gap:        '6px',
                  flexWrap:   'wrap',
                  alignItems: 'center',
                }}>
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginRight: '2px' }}>Sources:</span>
                  {msg.sources.map((s, j) => (
                    <span
                      key={j}
                      title={`${s.filename} — ${(s.score * 100).toFixed(0)}% match`}
                      style={{
                        fontSize:     '10px',
                        background:   'var(--bg-secondary)',
                        border:       '1px solid var(--border)',
                        borderRadius: '20px',
                        padding:      '2px 10px',
                        color:        'var(--accent)',
                        fontFamily:   'var(--font-mono)',
                        cursor:       'default',
                      }}
                    >
                      p.{s.page}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', paddingLeft: '40px' }}>
            {[0, 1, 2].map((d) => (
              <span
                key={d}
                style={{
                  width:        '7px',
                  height:       '7px',
                  borderRadius: '50%',
                  background:   'var(--accent)',
                  display:      'inline-block',
                  animation:    `pulse 1.2s ease-in-out ${d * 0.18}s infinite`,
                }}
              />
            ))}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ── Input ──────────────────────────────────────────── */}
      <div style={{
        padding:     '14px 20px',
        borderTop:   '1px solid var(--border)',
        background:  'var(--bg-secondary)',
        flexShrink:  0,
        position:    'sticky',
        bottom:      0,
        zIndex:      5,
      }}>
        <div style={{
          display:      'flex',
          gap:          '10px',
          alignItems:   'flex-end',
          background:   'var(--bg-card)',
          border:       `1px solid ${dragging ? 'var(--accent)' : 'var(--border)'}`,
          borderRadius: 'var(--radius-lg)',
          padding:      '10px 14px',
          transition:   'border-color 0.15s',
        }}
          onFocus={() => setDrag(true)}
          onBlur={() => setDrag(false)}
        >
          <textarea
            id="chat-input"
            ref={textareaRef}
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question from your study material…  (Enter to send, Shift+Enter for new line)"
            rows={1}
            style={{
              flex:         1,
              background:   'transparent',
              border:       'none',
              color:        'var(--text-primary)',
              fontSize:     '14px',
              resize:       'none',
              lineHeight:   '1.55',
              minHeight:    '22px',
              maxHeight:    '120px',
              overflow:     'auto',
            }}
          />
          <button
            id="send-btn"
            onClick={handleSend}
            disabled={loading || !input.trim()}
            style={{
              background:   loading || !input.trim() ? 'var(--border)' : 'var(--accent)',
              color:        loading || !input.trim() ? 'var(--text-muted)' : '#0a0a0d',
              borderRadius: 'var(--radius-md)',
              padding:      '8px 18px',
              fontSize:     '13px',
              fontWeight:   '600',
              fontFamily:   'var(--font-mono)',
              flexShrink:   0,
              alignSelf:    'flex-end',
              height:       '36px',
              transition:   'all 0.15s',
            }}
            onMouseEnter={e => { if (!loading && input.trim()) e.currentTarget.style.background = 'var(--accent-soft)' }}
            onMouseLeave={e => { if (!loading && input.trim()) e.currentTarget.style.background = 'var(--accent)' }}
          >
            {loading ? '···' : 'Ask →'}
          </button>
        </div>
        <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '6px', textAlign: 'center', fontFamily: 'var(--font-mono)' }}>
          Powered by Gemini · Answers grounded in your uploaded documents only
        </p>
      </div>
    </div>
  )
}
