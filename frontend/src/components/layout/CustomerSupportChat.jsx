import { useEffect, useRef, useState } from 'react'
import {
  sendCustomerSupportMessage,
  uploadSupportIssueImage,
} from '../../api/customerSupportApi.js'
import { useAuth } from '../../context/AuthContext.jsx'
import '../../styles/support-chat.css'

const initialMessages = [
  {
    role: 'assistant',
    content: 'Hi! I’m your AI assistant. How can I help?',
  },
]

function CustomerSupportChat() {
  const { user } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState(initialMessages)
  const [draft, setDraft] = useState('')
  const [selectedImage, setSelectedImage] = useState(null)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState('')
  const messagesEndRef = useRef(null)
  const imageInputRef = useRef(null)

  useEffect(() => {
    setIsOpen(false)
    setMessages(initialMessages)
    setError('')
    setSelectedImage(null)
  }, [user?._id])

  useEffect(() => {
    if (isOpen) messagesEndRef.current?.scrollIntoView({ block: 'end' })
  }, [error, isOpen, isSending, messages])

  if (user?.role !== 'CUSTOMER') return null

  const sendMessage = async (event) => {
    event.preventDefault()
    const message = draft.trim()
    const image = selectedImage
    if ((!message && !image) || isSending) return

    setError('')
    setIsSending(true)
    let imageSaved = false

    try {
      const conversation = messages
        .filter((entry) => ['customer', 'assistant'].includes(entry.role))
        .slice(-12)
        .map((entry) => ({ role: entry.role, content: entry.content }))
      if (image) {
        const issue = await uploadSupportIssueImage(image, message)
        imageSaved = true
        const imageMessage = {
          role: 'customer',
          content: message || 'Image attached to my support issue.',
          imageUrl: issue.data.image.url,
        }
        setMessages((current) => [...current, imageMessage])
        setSelectedImage(null)
        setDraft('')
        conversation.push({
          role: 'customer',
          content: 'I attached an image to my support issue. The image is not available for AI analysis yet.',
        })
      } else {
        setMessages((current) => [...current, { role: 'customer', content: message }])
        setDraft('')
      }

      if (message) {
        const response = await sendCustomerSupportMessage(message, conversation.slice(-12))
        setMessages((current) => [
          ...current,
          { role: 'assistant', content: response.data.assistant_message },
        ])
      } else {
        setMessages((current) => [
          ...current,
          { role: 'assistant', content: 'Image saved to your support issue. Image analysis will be added later.' },
        ])
      }
    } catch (requestError) {
      setError(
        imageSaved
          ? 'Your image was saved, but I could not get an AI response. Please resend your message.'
          : requestError?.response?.data?.message
            || 'Unable to reach customer support right now. Please try again.',
      )
    } finally {
      setIsSending(false)
    }
  }

  const selectImage = (event) => {
    const [image] = event.target.files || []
    event.target.value = ''
    if (!image) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(image.type)) {
      setSelectedImage(null)
      setError('Choose a JPEG, PNG, or WEBP image.')
      return
    }
    if (image.size > 5 * 1024 * 1024) {
      setSelectedImage(null)
      setError('Choose an image smaller than 5 MB.')
      return
    }
    setSelectedImage(image)
    setError('')
  }

  return (
    <div className="support-chat">
      {isOpen && (
        <section className="support-chat__panel" aria-label="Customer support chat">
          <header className="support-chat__header">
            <div>
              <strong>Foodie Hub Support</strong>
              <span>Order status and details</span>
            </div>
            <button
              className="support-chat__close"
              type="button"
              aria-label="Close customer support chat"
              onClick={() => setIsOpen(false)}
            >
              ×
            </button>
          </header>
          <div className="support-chat__messages" role="log" aria-live="polite">
            {messages.map((entry, index) => (
              <div
                className={`support-chat__message support-chat__message--${entry.role}`}
                key={`${entry.role}-${index}`}
              >
                {entry.imageUrl && (
                  <img className="support-chat__attachment" src={entry.imageUrl} alt="Image attached to support issue" />
                )}
                {entry.content && <p>{entry.content}</p>}
              </div>
            ))}
            {isSending && <p className="support-chat__typing">Thinking…</p>}
            {error && <p className="support-chat__error" role="alert">{error}</p>}
            <div ref={messagesEndRef} />
          </div>
          <form className="support-chat__form" onSubmit={sendMessage}>
            {selectedImage && (
              <div className="support-chat__attachment-preview">
                <span>{selectedImage.name}</span>
                <button
                  type="button"
                  aria-label="Remove selected image"
                  onClick={() => setSelectedImage(null)}
                >
                  ×
                </button>
              </div>
            )}
            <input
              ref={imageInputRef}
              className="support-chat__sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Choose an image"
              onChange={selectImage}
              disabled={isSending}
            />
            <button
              className="support-chat__attach"
              type="button"
              aria-label="Attach image"
              title="Attach image"
              onClick={() => imageInputRef.current?.click()}
              disabled={isSending}
            >
              <svg
                className="support-chat__attach-icon"
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
              >
                <path
                  d="m10 13.5 4-4m-6.5 6-1 1a3 3 0 0 1-4.2-4.2l4-4.1a3 3 0 0 1 4.2 0m5-3.7 1-1a3 3 0 1 1 4.2 4.2l-4 4.1a3 3 0 0 1-4.2 0"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <label className="support-chat__sr-only" htmlFor="support-chat-message">
              Message customer support
            </label>
            <input
              id="support-chat-message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask about your orders"
              maxLength={1000}
              disabled={isSending}
            />
            <button
              type="submit"
              disabled={isSending || (!draft.trim() && !selectedImage)}
            >
              Send
            </button>
          </form>
        </section>
      )}
      <button
        className="support-chat__toggle"
        type="button"
        aria-label={isOpen ? 'Close customer support chat' : 'Open customer support chat'}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        {isOpen ? (
          <span aria-hidden="true">×</span>
        ) : (
          <svg
            aria-hidden="true"
            className="support-chat__icon"
            viewBox="0 0 24 24"
            fill="none"
          >
            <path
              d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-9.5A7.5 7.5 0 0 1 10.5 4h2A7.5 7.5 0 0 1 20 11.5Z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M8 11h8M8 14.5h5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        )}
      </button>
    </div>
  )
}

export default CustomerSupportChat
