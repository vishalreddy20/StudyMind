/**
 * SourcePanel — displays retrieved source chunks with match scores.
 * Updates after every successful query.
 */
export default function SourcePanel({ sources }) {
  const copyCitation = async (source) => {
    const text = `${source.filename} p.${source.page} — ${source.excerpt}`
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // no-op if clipboard unavailable
    }
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{
        padding:      '16px 16px 12px',
        borderBottom: '1px solid var(--border)',
        flexShrink:   0,
      }}>
        <p style={{
          fontSize:      '9px',
          fontFamily:    'var(--font-mono)',
          color:         'var(--text-muted)',
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
        }}>
          Retrieved Sources
        </p>
        {sources.length > 0 && (
          <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {sources.length} chunk{sources.length !== 1 ? 's' : ''} used for this answer
          </p>
        )}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 14px' }}>

        {/* Empty state */}
        {sources.length === 0 && (
          <div style={{ padding: '24px 0', textAlign: 'center' }}>
            <p style={{ fontSize: '24px', marginBottom: '10px' }}>🔍</p>
            <p style={{
              fontSize:   '12px',
              color:      'var(--text-muted)',
              lineHeight: '1.6',
            }}>
              Source chunks will appear here after you ask a question.
            </p>
          </div>
        )}

        {/* Source cards */}
        {sources.map((s, i) => {
          const matchPct = Math.round(s.score * 100)
          const isOverviewSource = matchPct >= 100
          const matchColor = matchPct >= 80
            ? 'var(--success)'
            : matchPct >= 60
            ? 'var(--accent)'
            : 'var(--text-muted)'

          return (
            <div
              key={i}
              className="fade-in"
              style={{
                background:    'var(--bg-card)',
                border:        '1px solid var(--border)',
                borderRadius:  'var(--radius-md)',
                padding:       '12px',
                marginBottom:  '10px',
                transition:    'border-color 0.12s',
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-focus)'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
            >
              {/* Top row: page + match score */}
              <div style={{
                display:        'flex',
                justifyContent: 'space-between',
                alignItems:     'center',
                marginBottom:   '8px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{
                    fontSize:     '10px',
                    fontFamily:   'var(--font-mono)',
                    color:        'var(--accent)',
                    background:   'var(--accent-dim)',
                    padding:      '2px 8px',
                    borderRadius: '20px',
                    border:       '1px solid rgba(232,161,64,0.2)',
                  }}>
                    Page {s.page}
                  </span>
                  <span style={{
                    fontSize:   '9px',
                    fontFamily: 'var(--font-mono)',
                    color:      'var(--text-muted)',
                  }}>
                    Chunk {i + 1}
                  </span>
                </div>

                {/* Match score badge */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <div style={{
                    width:        '28px',
                    height:       '4px',
                    background:   'var(--border)',
                    borderRadius: '2px',
                    overflow:     'hidden',
                  }}>
                    <div style={{
                      width:      `${isOverviewSource ? 100 : matchPct}%`,
                      height:     '100%',
                      background: matchColor,
                      borderRadius: '2px',
                    }} />
                  </div>
                  <span style={{
                    fontSize:   '10px',
                    fontFamily: 'var(--font-mono)',
                    color:      matchColor,
                  }}>
                    {isOverviewSource ? 'used' : `${matchPct}%`}
                  </span>
                </div>
              </div>

              {/* Excerpt text */}
              <p style={{
                fontSize:   '11px',
                color:      'var(--text-secondary)',
                lineHeight: '1.6',
                fontFamily: 'var(--font-mono)',
                wordBreak:  'break-word',
              }}>
                "{s.excerpt}"
              </p>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => copyCitation(s)}
                  style={{
                    fontSize: '10px',
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--accent)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-xs)',
                    padding: '4px 8px',
                    background: 'transparent',
                  }}
                >
                  Copy citation
                </button>
              </div>

              {/* File name */}
              <p style={{
                fontSize:     '10px',
                color:        'var(--text-muted)',
                marginTop:    '8px',
                overflow:     'hidden',
                textOverflow: 'ellipsis',
                whiteSpace:   'nowrap',
                fontFamily:   'var(--font-mono)',
              }}
                title={s.filename}
              >
                📄 {s.filename}
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
