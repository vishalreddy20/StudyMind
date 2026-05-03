import { useMemo, useState } from 'react'
import FileUpload   from './components/FileUpload'
import ChatWindow   from './components/ChatWindow'
import DocumentList from './components/DocumentList'
import SourcePanel  from './components/SourcePanel'
import useChat      from './hooks/useChat'
import useUpload    from './hooks/useUpload'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'library', label: 'Library', icon: 'folder_open' },
  { id: 'flashcards', label: 'Flashcards', icon: 'style' },
  { id: 'analytics', label: 'Analytics', icon: 'insights' },
]

export default function App() {
  const [activeSources, setActiveSources] = useState([])
  const [activeDoc,     setActiveDoc]     = useState(null)
  const [activeView, setActiveView]       = useState('dashboard')
  const [modal, setModal]                = useState(null) // help | settings | design | null
  const [flippedCard, setFlippedCard]    = useState(null)

  const { messages, sendMessage, loading, clearMessages } = useChat(activeDoc, setActiveSources)
  const { upload, uploading, docs, docsLoading, refreshDocs } = useUpload()

  const stats = useMemo(() => {
    const totalPages = docs.reduce((sum, doc) => sum + (doc.pages || 0), 0)
    const totalChunks = docs.reduce((sum, doc) => sum + (doc.chunks || 0), 0)
    const questionCount = messages.filter((msg) => msg.role === 'user').length

    return {
      totalDocs: docs.length,
      totalPages,
      totalChunks,
      questionCount,
      activeSources: activeSources.length,
    }
  }, [docs, messages, activeSources.length])

  const flashcards = useMemo(() => {
    const basis = activeSources.length > 0
      ? activeSources
      : docs.map((doc) => ({
          filename: doc.filename,
          page: 1,
          excerpt: `${doc.pages} pages · ${doc.chunks} chunks indexed`,
          score: Math.min(0.99, Math.max(0.2, (doc.chunks || 1) / Math.max(1, stats.totalChunks || 1))),
        }))

    return basis.slice(0, 4).map((item, index) => ({
      id: `${item.filename || 'flashcard'}-${index}`,
      front: item.excerpt || item.filename || 'Study prompt',
      back: `${item.filename || 'Document'} · Page ${item.page || 1}`,
    }))
  }, [activeSources, docs, stats.totalChunks])

  const openPicker = () => {
    document.getElementById('pdf-file-input')?.click()
  }

  const openModal = (kind) => setModal(kind)
  const closeModal = () => setModal(null)

  const viewTitle = {
    dashboard: 'Dashboard',
    library: 'Library',
    flashcards: 'Flashcards',
    analytics: 'Analytics',
  }[activeView]

  const viewDescription = {
    dashboard: 'Overview of your active study workspace and latest evidence.',
    library: 'Browse uploaded PDFs, refresh the index, and choose a focused document.',
    flashcards: 'Turn evidence into quick recall cards from your indexed material.',
    analytics: 'Review document coverage, query activity, and grounded evidence counts.',
  }[activeView]

  const renderWorkspacePanel = () => {
    if (activeView === 'library') {
      return (
        <div style={panelCardStyle}>
          <div style={panelHeaderStyle}>
            <div>
              <div style={panelLabelStyle}>Library</div>
              <div style={panelValueStyle}>{stats.totalDocs} document{stats.totalDocs === 1 ? '' : 's'} indexed</div>
            </div>
            <button style={utilityButtonStyle} onClick={refreshDocs} disabled={docsLoading}>Refresh library</button>
          </div>
          <div style={gridStatsStyle}>
            <StatCard label="Pages" value={stats.totalPages} />
            <StatCard label="Chunks" value={stats.totalChunks} />
            <StatCard label="Focused doc" value={activeDoc || 'All docs'} />
            <StatCard label="Sources used" value={stats.activeSources} />
          </div>
        </div>
      )
    }

    if (activeView === 'flashcards') {
      return (
        <div style={panelCardStyle}>
          <div style={panelHeaderStyle}>
            <div>
              <div style={panelLabelStyle}>Flashcards</div>
              <div style={panelValueStyle}>Tap a card to flip it</div>
            </div>
            <button style={utilityButtonStyle} onClick={() => setFlippedCard(null)}>Reset</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
            {flashcards.length > 0 ? flashcards.map((card, index) => {
              const flipped = flippedCard === index
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setFlippedCard(flipped ? null : index)}
                  style={{ ...flashcardStyle, background: flipped ? 'var(--accent-dim)' : 'var(--bg-card)' }}
                >
                  <div style={flashcardTitleStyle}>{flipped ? 'Answer' : 'Question'}</div>
                  <div style={flashcardBodyStyle}>{flipped ? card.back : card.front}</div>
                  <div style={flashcardFooterStyle}>{flipped ? 'Click to see prompt' : 'Click to reveal answer'}</div>
                </button>
              )
            }) : (
              <div style={emptyStateStyle}>Upload a PDF and ask a question to generate flashcards from evidence.</div>
            )}
          </div>
        </div>
      )
    }

    if (activeView === 'analytics') {
      return (
        <div style={panelCardStyle}>
          <div style={panelHeaderStyle}>
            <div>
              <div style={panelLabelStyle}>Analytics</div>
              <div style={panelValueStyle}>Workspace activity and grounding metrics</div>
            </div>
            <button style={utilityButtonStyle} onClick={() => openModal('design')}>Design system</button>
          </div>
          <div style={gridStatsStyle}>
            <StatCard label="Questions asked" value={stats.questionCount} />
            <StatCard label="Docs indexed" value={stats.totalDocs} />
            <StatCard label="Pages parsed" value={stats.totalPages} />
            <StatCard label="Evidence blocks" value={stats.activeSources} />
          </div>
        </div>
      )
    }

    return (
      <div style={panelCardStyle}>
        <div style={panelHeaderStyle}>
          <div>
            <div style={panelLabelStyle}>Dashboard</div>
            <div style={panelValueStyle}>{stats.totalDocs} docs · {stats.totalPages} pages · {stats.totalChunks} chunks</div>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button style={utilityButtonStyle} onClick={openPicker}>Upload files</button>
            <button style={utilityButtonStyle} onClick={refreshDocs}>Refresh</button>
          </div>
        </div>
        <div style={gridStatsStyle}>
          <StatCard label="Documents" value={stats.totalDocs} />
          <StatCard label="Pages" value={stats.totalPages} />
          <StatCard label="Chunks" value={stats.totalChunks} />
          <StatCard label="Questions" value={stats.questionCount} />
        </div>
      </div>
    )
  }

  return (
    <div className="app-shell" style={shellStyle}>

      {/* ── LEFT SIDEBAR: Documents ─────────────────────── */}
      <aside className="left-sidebar" style={sidebarStyle}>
        {/* Branding */}
        <div style={brandStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <div>
              <div style={brandTitleStyle}>StudyMind</div>
              <div style={brandSubStyle}>NLP Study Assistant</div>
            </div>
            <button style={utilityButtonStyle} onClick={() => openModal('help')}>Help</button>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                style={{
                  ...navButtonStyle,
                  ...(activeView === item.id ? navButtonActiveStyle : null),
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ padding: '0 16px 12px' }}>
          <div style={{ display: 'grid', gap: '8px' }}>
            <button style={primaryButtonStyle} onClick={openPicker}>Upload Files</button>
            <button style={secondaryButtonStyle} onClick={refreshDocs} disabled={docsLoading}>Refresh Library</button>
            <button style={secondaryButtonStyle} onClick={() => openModal('settings')}>API / Settings</button>
            <button style={secondaryButtonStyle} onClick={() => openModal('design')}>Stitch Design</button>
          </div>
        </div>

        {/* File upload */}
        <FileUpload
          onUpload={upload}
          uploading={uploading}
          onSuccess={refreshDocs}
        />

        {/* Document list */}
        <DocumentList
          docs={docs}
          activeDoc={activeDoc}
          onSelect={setActiveDoc}
          onRefresh={refreshDocs}
          loading={docsLoading}
        />

        {/* Footer */}
        <div style={footerStyle}>
          <p style={{
            fontSize:   '9px',
            color:      'var(--text-muted)',
            fontFamily: 'var(--font-mono)',
            textAlign:  'center',
            lineHeight: '1.5',
          }}>
            Answers grounded in uploaded PDFs only
          </p>
        </div>
      </aside>

      {/* ── CENTER: Chat ──────────────────────────────────── */}
      <main className="center-pane" style={centerStyle}>
        <div style={centerTopStyle}>
          <div>
            <div style={centerTitleStyle}>{viewTitle}</div>
            <div style={centerSubStyle}>{viewDescription}</div>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button style={utilityButtonStyle} onClick={clearMessages}>Clear chat</button>
            <button style={utilityButtonStyle} onClick={() => openModal('settings')}>Workspace settings</button>
          </div>
        </div>

        {renderWorkspacePanel()}

        <div style={{ flex: '1 1 auto', minHeight: 0, overflow: 'visible' }}>
          <ChatWindow
            messages={messages}
            onSend={sendMessage}
            loading={loading}
            activeDoc={activeDoc}
            onClear={clearMessages}
          />
        </div>
      </main>

      {/* ── RIGHT SIDEBAR: Sources ────────────────────────── */}
      <aside className="sources-sidebar" style={sourcesSidebarStyle}>
        <SourcePanel sources={activeSources} />
      </aside>

      {modal && (
        <div style={modalOverlayStyle} onClick={closeModal}>
          <div style={modalCardStyle} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <div style={brandTitleStyle}>
                {modal === 'help' ? 'Help' : modal === 'settings' ? 'Workspace Settings' : 'Stitch Design'}
              </div>
              <button style={utilityButtonStyle} onClick={closeModal}>Close</button>
            </div>

            {modal === 'help' && (
              <div style={modalBodyStyle}>
                <p>Use the left sidebar to switch views, upload PDFs, and refresh the library.</p>
                <ul style={modalListStyle}>
                  <li>Upload a PDF, then ask questions in the chat panel.</li>
                  <li>Select a document to scope queries to one file.</li>
                  <li>Copy citations from the Sources panel when you need references.</li>
                </ul>
              </div>
            )}

            {modal === 'settings' && (
              <div style={modalBodyStyle}>
                <div style={modalGridStyle}>
                  <StatCard label="Docs" value={stats.totalDocs} />
                  <StatCard label="Questions" value={stats.questionCount} />
                  <StatCard label="Active doc" value={activeDoc || 'All docs'} />
                  <StatCard label="Sources" value={stats.activeSources} />
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '14px' }}>
                  <button style={primaryButtonStyle} onClick={openPicker}>Upload Files</button>
                  <button style={secondaryButtonStyle} onClick={refreshDocs}>Refresh Library</button>
                  <button style={secondaryButtonStyle} onClick={clearMessages}>Clear Chat</button>
                </div>
              </div>
            )}

            {modal === 'design' && (
              <div style={modalBodyStyle}>
                <p style={{ marginBottom: '12px' }}>This workspace uses the Stitch / Luminous Focus design language:</p>
                <div style={swatchGridStyle}>
                  <Swatch label="Primary" value="#e8914a" />
                  <Swatch label="Surface" value="#111114" />
                  <Swatch label="Card" value="#18181c" />
                  <Swatch label="Text" value="#f4f1ec" />
                </div>
                <p style={{ marginTop: '12px', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                  Fonts: Syne · Instrument Sans · JetBrains Mono
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value }) {
  return (
    <div style={statCardStyle}>
      <div style={statLabelStyle}>{label}</div>
      <div style={statValueStyle}>{value}</div>
    </div>
  )
}

function Swatch({ label, value }) {
  return (
    <div style={swatchStyle}>
      <div style={{ ...swatchColorStyle, background: value }} />
      <div style={swatchLabelStyle}>{label}</div>
      <div style={swatchValueStyle}>{value}</div>
    </div>
  )
}

const shellStyle = {
  display: 'grid',
  gridTemplateColumns: 'minmax(240px, 280px) minmax(0, 1fr) minmax(280px, 340px)',
  minHeight: '100dvh',
  background: 'var(--bg-primary)',
  overflow: 'visible',
}

const sidebarStyle = {
  borderRight: '1px solid var(--border)',
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  overflow: 'visible',
  background: 'linear-gradient(180deg, var(--bg-secondary), var(--bg-primary))',
}

const sourcesSidebarStyle = {
  borderLeft: '1px solid var(--border)',
  minHeight: '100dvh',
  overflow: 'visible',
  background: 'linear-gradient(180deg, var(--bg-secondary), var(--bg-primary))',
  display: 'flex',
  flexDirection: 'column',
}

const brandStyle = {
  padding: '18px 16px 14px',
  borderBottom: '1px solid var(--border)',
  flexShrink: 0,
}

const brandTitleStyle = {
  fontFamily: 'var(--font-display)',
  fontSize: '18px',
  fontWeight: '800',
  color: 'var(--text-primary)',
  letterSpacing: '-0.02em',
}

const brandSubStyle = {
  fontSize: '11px',
  color: 'var(--text-muted)',
  fontFamily: 'var(--font-mono)',
  marginTop: '3px',
}

const navButtonStyle = {
  flex: '1 1 48%',
  background: 'transparent',
  border: '1px solid var(--border)',
  color: 'var(--text-secondary)',
  borderRadius: 'var(--radius-md)',
  padding: '8px 10px',
  fontFamily: 'var(--font-mono)',
  fontSize: '11px',
}

const navButtonActiveStyle = {
  background: 'var(--accent-dim)',
  borderColor: 'rgba(232, 145, 74, 0.35)',
  color: 'var(--accent)',
}

const utilityButtonStyle = {
  background: 'transparent',
  border: '1px solid var(--border)',
  color: 'var(--text-secondary)',
  borderRadius: 'var(--radius-sm)',
  padding: '6px 10px',
  fontFamily: 'var(--font-mono)',
  fontSize: '10px',
}

const primaryButtonStyle = {
  background: 'var(--accent)',
  border: '1px solid rgba(232, 145, 74, 0.35)',
  color: '#09090b',
  borderRadius: 'var(--radius-md)',
  padding: '10px 12px',
  fontFamily: 'var(--font-mono)',
  fontSize: '12px',
  fontWeight: '700',
}

const secondaryButtonStyle = {
  background: 'transparent',
  border: '1px solid var(--border)',
  color: 'var(--text-secondary)',
  borderRadius: 'var(--radius-md)',
  padding: '10px 12px',
  fontFamily: 'var(--font-mono)',
  fontSize: '12px',
  fontWeight: '600',
}

const footerStyle = {
  padding: '10px 16px',
  borderTop: '1px solid var(--border)',
  flexShrink: 0,
}

const centerStyle = {
  display: 'flex',
  flexDirection: 'column',
  overflow: 'visible',
  background: 'var(--bg-primary)',
  minWidth: 0,
  minHeight: '100dvh',
}

const centerTopStyle = {
  padding: '14px 20px',
  borderBottom: '1px solid var(--border)',
  background: 'rgba(17,17,20,0.9)',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: '12px',
}

const centerTitleStyle = {
  fontFamily: 'var(--font-display)',
  fontSize: '20px',
  fontWeight: '800',
  color: 'var(--text-primary)',
}

const centerSubStyle = {
  fontSize: '12px',
  color: 'var(--text-muted)',
  marginTop: '4px',
}

const panelCardStyle = {
  margin: '16px 20px 0',
  padding: '14px',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-xl)',
  background: 'linear-gradient(180deg, rgba(24,24,28,0.92), rgba(17,17,20,0.95))',
  boxShadow: 'var(--shadow-sm)',
}

const panelHeaderStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '12px',
  marginBottom: '12px',
  flexWrap: 'wrap',
}

const panelLabelStyle = {
  fontFamily: 'var(--font-mono)',
  fontSize: '10px',
  textTransform: 'uppercase',
  letterSpacing: '0.12em',
  color: 'var(--text-muted)',
}

const panelValueStyle = {
  fontFamily: 'var(--font-display)',
  fontSize: '16px',
  fontWeight: '700',
  color: 'var(--text-primary)',
  marginTop: '4px',
}

const gridStatsStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
  gap: '10px',
}

const statCardStyle = {
  padding: '10px 12px',
  borderRadius: 'var(--radius-md)',
  border: '1px solid var(--border)',
  background: 'rgba(17,17,20,0.88)',
}

const statLabelStyle = {
  fontFamily: 'var(--font-mono)',
  fontSize: '10px',
  color: 'var(--text-muted)',
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
}

const statValueStyle = {
  fontFamily: 'var(--font-display)',
  fontSize: '16px',
  color: 'var(--text-primary)',
  marginTop: '6px',
}

const flashcardStyle = {
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-lg)',
  padding: '14px',
  textAlign: 'left',
  cursor: 'pointer',
  minHeight: '140px',
}

const flashcardTitleStyle = {
  fontFamily: 'var(--font-mono)',
  fontSize: '10px',
  color: 'var(--text-muted)',
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
  marginBottom: '10px',
}

const flashcardBodyStyle = {
  fontFamily: 'var(--font-display)',
  fontSize: '16px',
  color: 'var(--text-primary)',
  lineHeight: '1.45',
}

const flashcardFooterStyle = {
  marginTop: '12px',
  fontFamily: 'var(--font-mono)',
  fontSize: '10px',
  color: 'var(--accent)',
}

const emptyStateStyle = {
  padding: '18px',
  borderRadius: 'var(--radius-md)',
  border: '1px dashed var(--border)',
  color: 'var(--text-muted)',
  fontFamily: 'var(--font-mono)',
  fontSize: '12px',
  lineHeight: '1.6',
}

const modalOverlayStyle = {
  position: 'fixed',
  inset: 0,
  zIndex: 1000,
  background: 'rgba(0,0,0,0.6)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '20px',
}

const modalCardStyle = {
  width: 'min(760px, 100%)',
  borderRadius: '20px',
  border: '1px solid var(--border)',
  background: 'linear-gradient(180deg, rgba(24,24,28,0.98), rgba(17,17,20,0.98))',
  padding: '18px',
  boxShadow: '0 18px 60px rgba(0,0,0,0.4)',
}

const modalBodyStyle = {
  marginTop: '14px',
  color: 'var(--text-secondary)',
  fontSize: '14px',
  lineHeight: '1.6',
}

const modalListStyle = {
  marginTop: '10px',
  paddingLeft: '20px',
  display: 'grid',
  gap: '8px',
}

const modalGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
  gap: '10px',
}

const swatchGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
  gap: '10px',
}

const swatchStyle = {
  borderRadius: 'var(--radius-md)',
  border: '1px solid var(--border)',
  overflow: 'hidden',
  background: 'var(--bg-secondary)',
}

const swatchColorStyle = {
  height: '52px',
}

const swatchLabelStyle = {
  padding: '8px 10px 2px',
  fontFamily: 'var(--font-mono)',
  fontSize: '11px',
  color: 'var(--text-primary)',
}

const swatchValueStyle = {
  padding: '0 10px 10px',
  fontFamily: 'var(--font-mono)',
  fontSize: '10px',
  color: 'var(--text-muted)',
}
