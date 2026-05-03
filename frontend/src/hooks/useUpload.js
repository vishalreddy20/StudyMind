import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import { API } from '../api'

/**
 * useUpload — manages document upload and document list state.
 */
export default function useUpload() {
  const [uploading, setUploading] = useState(false)
  const [docs, setDocs]           = useState([])
  const [docsLoading, setDocsLoading] = useState(true)

  const refreshDocs = useCallback(async () => {
    setDocsLoading(true)
    try {
      const { data } = await axios.get(`${API}/documents`)
      setDocs(Array.isArray(data) ? data : [])
    } catch {
      setDocs([])
    } finally {
      setDocsLoading(false)
    }
  }, [])

  // Load document list on mount
  useEffect(() => {
    refreshDocs()
  }, [refreshDocs])

  /**
   * Upload a PDF file with progress tracking.
   *
   * @param {File}     file        - The PDF File object
   * @param {Function} onProgress  - Callback(percent: number)
   * @returns {Object}             - API response data
   * @throws  {AxiosError}         - On API failure (caller handles UI)
   */
  const upload = async (file, onProgress) => {
    setUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)

      const { data } = await axios.post(`${API}/upload`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          if (e.total) {
            onProgress(Math.round((e.loaded / e.total) * 100))
          }
        },
      })

      await refreshDocs()
      return data
    } finally {
      setUploading(false)
    }
  }

  return { upload, uploading, docs, docsLoading, refreshDocs }
}
