import { useState, useCallback } from 'react'
import axios from 'axios'
import { API } from '../api'

/**
 * useChat — manages conversation state and API communication.
 *
 * @param {string|null} activeDoc  - filename to filter search scope (null = all docs)
 * @param {Function}    setActiveSources - updates SourcePanel after each answer
 */
export default function useChat(activeDoc, setActiveSources) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hi! I\'m **StudyMind**, your NLP Study Assistant. Upload a PDF and ask me anything from your study material.\n\n' +
        'I answer **only from what you upload** — with page citations, no hallucinations.',
      sources: [],
      found: true,
    },
  ])
  const [loading, setLoading] = useState(false)

  const sendMessage = useCallback(
    async (question) => {
      const q = question.trim()
      if (!q || loading) return

      // Append user message immediately for responsive feel
      const userMsg = { role: 'user', content: q, sources: [] }
      setMessages((prev) => [...prev, userMsg])
      setLoading(true)
      setActiveSources([])

      try {
        const { data } = await axios.post(`${API}/query`, {
          question: q,
          filename: activeDoc || undefined,
        })

        const assistantMsg = {
          role:    'assistant',
          content: data.answer,
          sources: data.sources,
          found:   data.found_in_material,
        }

        setMessages((prev) => [...prev, assistantMsg])
        setActiveSources(data.sources)

      } catch (err) {
        const detail = err?.response?.data?.detail
        let errorMsg =
          'Something went wrong. Please make sure the backend is running.'

        if (err?.response?.status === 429) {
          errorMsg = detail || 'Rate limit hit. Please wait 30 seconds and try again.'
        } else if (err?.response?.status === 503) {
          errorMsg = detail || 'A service is temporarily unavailable. Please retry.'
        } else if (detail) {
          errorMsg = detail
        }

        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: `⚠️ ${errorMsg}`, sources: [], found: false },
        ])
      } finally {
        setLoading(false)
      }
    },
    [activeDoc, loading, setActiveSources]
  )

  const clearMessages = useCallback(() => {
    setMessages([
      {
        role: 'assistant',
        content: 'Conversation cleared. Upload a PDF and ask me anything.',
        sources: [],
        found: true,
      },
    ])
    setActiveSources([])
  }, [setActiveSources])

  return { messages, sendMessage, loading, clearMessages }
}
