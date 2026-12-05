import { useState, useEffect } from 'react'
import { registrationsApi } from '../services/api'
import { isUserLoggedIn } from '../utils/auth'
import './MyRegistrations.css'

function MyRegistrations({ isOpen, onClose }) {
  const [registrations, setRegistrations] = useState([])

  useEffect(() => {
    if (!isOpen) return

    const loadRegistrations = async () => {
      const savedRegistrations = JSON.parse(
        localStorage.getItem('hivex-registrations') || '[]'
      )

      if (!isUserLoggedIn()) {
        setRegistrations(savedRegistrations)
        return
      }

      try {
        const backendList = await registrationsApi.getMy()
        const backendItems = (backendList || []).map((r) => ({
          id: r._id,
          backendId: r._id,
          clubName: r.clubId?.name || 'HiveX Administration',
          eventName:
            r.eventId?.title ||
            r.postId?.title ||
            (r.postId?.content ? r.postId.content.slice(0, 60) : 'Campus Registration'),
          registrationType: r.registrationType || 'single',
          status: r.status || 'pending',
          submittedAt: r.createdAt,
          name: r.name,
          rollNumber: r.rollNumber,
          email: r.email,
          year: r.year,
          className: r.className || r.division,
          teamName: r.teamName || null,
          teamMembers: Array.isArray(r.teamMembers) && r.teamMembers.length > 0 ? r.teamMembers : null,
          ticketCount: r.registrationType === 'ticket' ? r.ticketCount : null,
          passCategory: r.passCategory || ''
        }))

        // Merge: keep all backend items, add local-only items that don't match any backend item
        const merged = [...backendItems]
        savedRegistrations.forEach((localItem) => {
          const alreadyInBackend = backendItems.some(
            (b) =>
              b.id === localItem.id ||
              (b.eventName.toLowerCase() === localItem.eventName?.toLowerCase() &&
               b.rollNumber?.toLowerCase() === localItem.rollNumber?.toLowerCase())
          )
          if (!alreadyInBackend) {
            merged.push(localItem)
          }
        })

        setRegistrations(merged)
      } catch (err) {
        console.warn('Could not fetch backend registrations, falling back to local:', err)
        setRegistrations(savedRegistrations)
      }
    }

    loadRegistrations()

    window.addEventListener('storage', loadRegistrations)
    window.addEventListener('hivex-registration-submitted', loadRegistrations)

    return () => {
      window.removeEventListener('storage', loadRegistrations)
      window.removeEventListener('hivex-registration-submitted', loadRegistrations)
    }
  }, [isOpen])

  if (!isOpen) return null

  const getStatusLabel = (status) => {
    if (status === 'approved') {
      return '✅ Approved'
    }

    if (status === 'rejected') {
      return '❌ Rejected'
    }

    return '⏳ Pending'
  }

  const getStatusClass = (status) => {
    if (status === 'approved') {
      return 'approved'
    }

    if (status === 'rejected') {
      return 'rejected'
    }

    return 'pending'
  }

  return (
    <div
      className="modal-backdrop fade-in"
      onClick={onClose}
    >
      <div
        className="modal-content registrations-modal pop-in"
        onClick={(e) => e.stopPropagation()}
      >

        <div className="modal-header">

          <div className="modal-title">

            <span className="modal-badge">
              📋 Applications
            </span>

            <h2>My Registrations</h2>

          </div>

          <button
            className="modal-close-btn"
            onClick={onClose}
          >
            ✕
          </button>

        </div>

        <div className="modal-body">

          {registrations.length === 0 ? (

            <div className="empty-registrations">

              <div className="empty-icon">
                📋
              </div>

              <h3>No registrations yet</h3>

              <p>
                When you register for a club event or
                volunteer opportunity, it will appear here.
              </p>

            </div>

          ) : (

            <div className="registrations-list">

              {registrations.map((registration) => (

                <div
                  className="my-registration-card"
                  key={registration.id}
                >

                  <div className="registration-card-top">

                    <div>

                      <h3>
                        {registration.eventName}
                      </h3>

                      <p className="registration-club">
                        {registration.clubName}
                      </p>

                    </div>

                    <span
                      className={`my-registration-status ${getStatusClass(
                        registration.status
                      )}`}
                    >
                      {getStatusLabel(
                        registration.status
                      )}
                    </span>

                  </div>

                  <div className="registration-details">

                    <p>
                      <strong>Registration Type:</strong>{' '}
                      <span style={{ textTransform: 'capitalize' }}>{registration.registrationType}</span>
                    </p>

                    {registration.teamName && (
                      <p>
                        <strong>🏆 Team Name:</strong> {registration.teamName}
                      </p>
                    )}

                    {registration.teamMembers && registration.teamMembers.length > 0 && (
                      <div style={{ margin: '6px 0', background: 'var(--bg-main)', padding: '8px', borderRadius: '6px' }}>
                        <strong>👥 Squad Members ({registration.teamMembers.length + 1}):</strong>
                        <ul style={{ margin: '4px 0 0 16px', padding: 0, fontSize: '12px' }}>
                          <li>👑 {registration.name} (Captain) - {registration.rollNumber}</li>
                          {registration.teamMembers.map((tm, idx) => (
                            <li key={idx}>👤 {tm.name} - {tm.rollNumber} ({tm.className})</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {registration.ticketCount && (
                      <p>
                        <strong>🎟️ Pass Details:</strong> {registration.ticketCount}x {registration.passCategory} ({registration.paymentMode})
                      </p>
                    )}

                    <p>
                      <strong>Leader / Applicant:</strong>{' '}
                      {registration.name} ({registration.rollNumber})
                    </p>

                    <p>
                      <strong>Email:</strong>{' '}
                      {registration.email}
                    </p>

                    <p>
                      <strong>Submitted:</strong>{' '}
                      {new Date(
                        registration.submittedAt
                      ).toLocaleString()}
                    </p>

                  </div>

                  {registration.status === 'approved' && (
                    <div className="registration-message approved-message">
                      🎉 Your registration has been approved.
                    </div>
                  )}

                  {registration.status === 'rejected' && (
                    <div className="registration-message rejected-message">
                      Your registration was not approved by the
                      club.
                    </div>
                  )}

                  {registration.status === 'pending' && (
                    <div className="registration-message pending-message">
                      ⏳ Your registration is waiting for review
                      by the club admin.
                    </div>
                  )}

                </div>

              ))}

            </div>

          )}

        </div>

      </div>
    </div>
  )
}

export default MyRegistrations