import axios from 'axios'
import { API } from '../api'

/**
 * DocumentList — shows all indexed PDFs.
 * Click to filter chat to that document; click X to delete.
 */
export default function DocumentList({ docs, activeDoc, onSelect, onRefresh, loading }) {
  const deleteDoc = async (filename, e) => {
    e.stopPropagation()
    const confirmed = window.confirm(`Remove "${filename}" from the search index?\n\nThis will delete all indexed chunks for this file.`)
    if (!confirmed) return

    try {
      await axios.delete(`${API}/documents/${encodeURIComponent(filename)}`)
      onRefresh()
      if (activeDoc === filename) onSelect(null)
    } catch (err) {
      const detail = err?.response?.data?.detail || 'Delete failed.'
      alert(detail)
    }
  }

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '12px 14px' }}>
      {/* Section label */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', gap: '10px' }}>
        <p style={{
          fontSize:      '9px',
          fontFamily:    'var(--font-mono)',
          color:         'var(--text-muted)',
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
        }}>
          Indexed Documents ({docs.length})
        </p>
        <button
          id="refresh-docs-btn"
          onClick={onRefresh}
          disabled={loading}
          style={{
            fontSize: '10px',
            fontFamily: 'var(--font-mono)',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-xs)',
            padding: '4px 8px',
            background: 'transparent',
          }}
        >
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {[1, 2].map((n) => (
            <div key={n} style={{
              height:       '48px',
              borderRadius: 'var(--radius-sm)',
              background:   'var(--bg-card)',
              border:       '1px solid var(--border)',
              animation:    'shimmer 1.5s ease infinite',
              backgroundImage: 'linear-gradient(90deg, var(--bg-card) 25%, var(--bg-hover) 50%, var(--bg-card) 75%)',
              backgroundSize: '200% 100%',
            }} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && docs.length === 0 && (
        <div style={{
          padding:      '20px 12px',
          textAlign:    'center',
          color:        'var(--text-muted)',
        }}>
          <p style={{ fontSize: '22px', marginBottom: '8px' }}>📭</p>
          <p style={{ fontSize: '12px', lineHeight: '1.5' }}>
            No documents yet.<br />Upload a PDF above to get started.
          </p>
        </div>
      )}

      {/* Document list */}
      {!loading && docs.map((doc) => {
        const isActive = activeDoc === doc.filename
        return (
          <div
            key={doc.filename}
            id={`doc-${doc.filename.replace(/\W/g, '-')}`}
            onClick={() => onSelect(isActive ? null : doc.filename)}
            style={{
              display:      'flex',
              alignItems:   'center',
              gap:          '8px',
              padding:      '8px 10px',
              borderRadius: 'var(--radius-sm)',
              marginBottom: '4px',
              cursor:       'pointer',
              background:   isActive ? 'var(--accent-dim)' : 'transparent',
              border:       `1px solid ${isActive ? 'rgba(232,161,64,0.3)' : 'transparent'}`,
              transition:   'all 0.12s ease',
            }}
            onMouseEnter={e => {
              if (!isActive) {
                e.currentTarget.style.background = 'var(--bg-hover)'
                e.currentTarget.style.borderColor = 'var(--border)'
              }
            }}
            onMouseLeave={e => {
              if (!isActive) {
                e.currentTarget.style.background = 'transparent'
                e.currentTarget.style.borderColor = 'transparent'
              }
            }}
          >
            {/* Icon */}
            <span style={{ fontSize: '14px', flexShrink: 0 }}>
              {isActive ? '🎯' : '📄'}
            </span>

            {/* Info */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{
                fontSize:     '12px',
                fontWeight:   '500',
                color:        isActive ? 'var(--accent)' : 'var(--text-primary)',
                overflow:     'hidden',
                textOverflow: 'ellipsis',
                whiteSpace:   'nowrap',
              }}>
                {doc.filename}
              </p>
              <p style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {doc.pages}p · {doc.chunks} chunks
              </p>
            </div>

            {/* Delete button */}
            <button
              id={`delete-${doc.filename.replace(/\W/g, '-')}`}
              onClick={(e) => deleteDoc(doc.filename, e)}
              title={`Remove "${doc.filename}"`}
              style={{
                fontSize:     '11px',
                color:        'var(--text-muted)',
                padding:      '3px 7px',
                borderRadius: 'var(--radius-xs)',
                flexShrink:   0,
                transition:   'all 0.12s',
              }}
              onMouseEnter={e => { e.currentTarget.style.color = 'var(--danger)'; e.currentTarget.style.background = 'var(--danger-dim)' }}
              onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'transparent' }}
            >
              ✕
            </button>
          </div>
        )
      })}

      {/* Hint when a doc is active */}
      {activeDoc && (
        <p style={{
          fontSize:   '10px',
          color:      'var(--text-muted)',
          marginTop:  '12px',
          lineHeight: '1.5',
          fontFamily: 'var(--font-mono)',
        }}>
          Click document again to search all files
        </p>
      )}
    </div>
  )
}
