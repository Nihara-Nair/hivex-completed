import { useState } from 'react'
import './HelpModal.css'

function HelpModal({ isOpen, onClose }) {
  const [submitted, setSubmitted] = useState(false)
  const [queryForm, setQueryForm] = useState({ name: '', email: '', query: '' })

  if (!isOpen) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    setSubmitted(true)
    setTimeout(() => {
      setSubmitted(false)
      setQueryForm({ name: '', email: '', query: '' })
      onClose()
    }, 2000)
  }

  return (
    <div className="modal-backdrop fade-in" onClick={onClose}>
      <div
        className="modal-content help-modal pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title">
            <span className="modal-badge">❓ HELP & SUPPORT</span>
            <h2>How Can We Help You?</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="help-modal-body">
          {/* FAQ Accordion Section */}
          <div className="help-section">
            <h4>💡 Frequently Asked Questions</h4>

            <details className="help-faq-item">
              <summary>How do I register for a club or event?</summary>
              <p>Navigate to the All Campus Clubs page, click on any club card, and click "Register Now" or use the floating Join (+) button at the bottom.</p>
            </details>

            <details className="help-faq-item">
              <summary>How can I become a Club Admin?</summary>
              <p>Submit a request through your profile settings or register via the Club Admin portal. A Super Admin will review and approve your application.</p>
            </details>

            <details className="help-faq-item">
              <summary>Where can I see my registered events?</summary>
              <p>Click your Profile icon on the top right, then select "My Registrations" or "My Booked Tickets / RSVPs".</p>
            </details>
          </div>

          {/* Quick Support Contacts */}
          <div className="help-contacts-grid">
            <div className="help-contact-card">
              <span>📧 Email Support</span>
              <strong>support@hivex.edu</strong>
            </div>
            <div className="help-contact-card">
              <span>📞 Campus Hotline</span>
              <strong>+91 (080) 2345-6789</strong>
            </div>
          </div>

          {/* Contact Support Form */}
          <div className="help-section" style={{ marginTop: '16px' }}>
            <h4>📩 Send a Message to Campus Helpdesk</h4>

            {submitted ? (
              <div className="help-success-box">
                ✅ Your query has been submitted! Our support team will get back to you shortly.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="help-form">
                <input
                  type="text"
                  placeholder="Your Name"
                  required
                  value={queryForm.name}
                  onChange={(e) => setQueryForm({ ...queryForm, name: e.target.value })}
                />
                <input
                  type="email"
                  placeholder="Your Campus Email"
                  required
                  value={queryForm.email}
                  onChange={(e) => setQueryForm({ ...queryForm, email: e.target.value })}
                />
                <textarea
                  rows={3}
                  placeholder="Describe your issue or question..."
                  required
                  value={queryForm.query}
                  onChange={(e) => setQueryForm({ ...queryForm, query: e.target.value })}
                />
                <button type="submit" className="help-submit-btn">
                  📤 Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default HelpModal
