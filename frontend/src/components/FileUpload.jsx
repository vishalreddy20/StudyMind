import { useRef, useState } from 'react'

/**
 * FileUpload — drag-and-drop + click-to-upload PDF component.
 * Shows upload progress bar, success/error feedback.
 */
export default function FileUpload({ onUpload, uploading, onSuccess }) {
  const inputRef              = useRef()
  const [progress, setProgress] = useState(0)
  const [status, setStatus]     = useState(null)   // null | 'success' | 'error'
  const [message, setMessage]   = useState('')
  const [isDragOver, setDragOver] = useState(false)

  const reset = () => {
    setProgress(0)
    setStatus(null)
    setMessage('')
  }

  const handleFile = async (file) => {
    if (!file) return

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setStatus('error')
      setMessage('Only PDF files are allowed.')
      return
    }

    reset()

    try {
      const result = await onUpload(file, setProgress)
      setStatus('success')
      setMessage(`✓ ${result.chunks_indexed} chunks indexed across ${result.pages} pages`)
      onSuccess()
      // Auto-clear success after 4s
      setTimeout(reset, 4000)
    } catch (e) {
      setStatus('error')
      const detail = e?.response?.data?.detail
      setMessage(detail || 'Upload failed. Check the file and try again.')
    }
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  const onDragOver = (e) => { e.preventDefault(); setDragOver(true) }
  const onDragLeave = () => setDragOver(false)

  return (
    <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
      {/* Drop zone */}
      <div
        id="pdf-drop-zone"
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => !uploading && inputRef.current.click()}
        style={{
          border:       `1.5px dashed ${isDragOver ? 'var(--accent)' : 'var(--border)'}`,
          borderRadius: 'var(--radius-md)',
          padding:      '16px 12px',
          textAlign:    'center',
          cursor:       uploading ? 'not-allowed' : 'pointer',
          background:   isDragOver ? 'var(--accent-dim)' : 'var(--bg-secondary)',
          transition:   'all 0.15s',
          userSelect:   'none',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          id="pdf-file-input"
          accept=".pdf"
          style={{ display: 'none' }}
          onChange={(e) => handleFile(e.target.files[0])}
        />

        {/* Icon */}
        <div style={{
          fontSize:    '20px',
          marginBottom: '6px',
          opacity:     uploading ? 0.5 : 1,
        }}>
          {uploading ? '⏳' : isDragOver ? '📂' : '📄'}
        </div>

        <p style={{
          fontSize: '12px',
          color:    uploading ? 'var(--text-muted)' : isDragOver ? 'var(--accent)' : 'var(--text-secondary)',
          fontWeight: '500',
        }}>
          {uploading
            ? `Uploading… ${progress}%`
            : isDragOver
            ? 'Drop to index'
            : 'Drop PDF or click to upload'}
        </p>
        {!uploading && (
          <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '3px' }}>
            Max 50MB · PDF only
          </p>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            if (!uploading) inputRef.current?.click()
          }}
          disabled={uploading}
          style={{
            marginTop: '10px',
            background: uploading ? 'var(--border)' : 'var(--accent)',
            color: uploading ? 'var(--text-muted)' : '#09090b',
            borderRadius: 'var(--radius-md)',
            padding: '8px 14px',
            fontSize: '12px',
            fontWeight: '600',
            fontFamily: 'var(--font-mono)',
            cursor: uploading ? 'not-allowed' : 'pointer',
          }}
        >
          Browse PDFs
        </button>
      </div>

      {/* Progress bar */}
      {uploading && (
        <div style={{
          marginTop:    '8px',
          height:       '3px',
          background:   'var(--border)',
          borderRadius: '3px',
          overflow:     'hidden',
        }}>
          <div style={{
            height:     '100%',
            width:      `${progress}%`,
            background: 'linear-gradient(90deg, var(--accent-soft), var(--accent))',
            transition: 'width 0.2s ease',
            borderRadius: '3px',
          }} />
        </div>
      )}

      {/* Status message */}
      {status && (
        <p
          className="fade-in"
          style={{
            marginTop:  '7px',
            fontSize:   '11px',
            color:      status === 'success' ? 'var(--success)' : 'var(--danger)',
            fontFamily: status === 'success' ? 'var(--font-sans)' : 'var(--font-sans)',
            lineHeight: '1.4',
          }}
        >
          {message}
        </p>
      )}
    </div>
  )
}
