import { useState, useEffect } from 'react'
import { queriesApi } from '../services/api'
import { isUserLoggedIn, getLoggedInStudent } from '../utils/auth'
import './AskClubModal.css'

function AskClubModal({
  isOpen,
  onClose,
  clubName,
  clubId
}) {
  const currentStudent = getLoggedInStudent()

  const [formData, setFormData] = useState({
    name: currentStudent?.name || '',
    email: currentStudent?.email || '',
    question: ''
  })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isOpen && currentStudent) {
      setFormData((prev) => ({
        ...prev,
        name: currentStudent.name || prev.name,
        email: currentStudent.email || prev.email
      }))
    }
  }, [isOpen])

  const handleChange = (e) => {
    const { name, value } = e.target

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.question.trim()
    ) {
      alert('Please fill in all fields.')
      return
    }

    if (isUserLoggedIn() && !clubId) {
      alert(
        "This club isn't connected to the server yet, so your question could not be sent. Please try again later or contact the administrator."
      )
      return
    }

    if (isUserLoggedIn() && clubId) {
      try {
        setLoading(true)
        await queriesApi.create(clubId, formData.question.trim())
        alert('Your question has been sent to the club! 💬')
        setFormData({
          name: currentStudent?.name || '',
          email: currentStudent?.email || '',
          question: ''
        })
        onClose()
        return
      } catch (err) {
        console.error('Failed to send question via backend:', err)
        alert(err.message || 'Failed to send question to club.')
        return
      } finally {
        setLoading(false)
      }
    }

    // Fallback to local storage
    const savedQueries = JSON.parse(
      localStorage.getItem('hivex-club-queries') || '[]'
    )

    const newQuery = {
      id: Date.now(),
      clubName,
      name: formData.name,
      email: formData.email,
      question: formData.question,
      status: 'pending',
      reply: '',
      submittedAt: new Date().toISOString()
    }

    savedQueries.unshift(newQuery)
    localStorage.setItem(
      'hivex-club-queries',
      JSON.stringify(savedQueries)
    )

    alert('Your question has been sent to the club! 💬')
    setFormData({
      name: currentStudent?.name || '',
      email: currentStudent?.email || '',
      question: ''
    })
    onClose()
  }

  if (!isOpen) return null

  return (
    <div
      className="modal-backdrop fade-in"
      onClick={onClose}
    >
      <div
        className="modal-content ask-club-modal pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title">
            <span className="modal-badge">
              💬 Ask Club
            </span>
            <h2>{clubName}</h2>
          </div>

          <button
            className="modal-close-btn"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="modal-body">
          <p className="ask-club-intro">
            Have a question about this club, event,
            volunteering opportunity or activity?
            Send it to the club admin.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter your name"
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label>College Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your college email"
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label>Your Question</label>
              <textarea
                name="question"
                value={formData.question}
                onChange={handleChange}
                placeholder="Type your question..."
                rows="5"
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              className="ask-club-submit"
              disabled={loading}
            >
              {loading ? 'Sending...' : '💬 Send Question'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default AskClubModal