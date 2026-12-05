import { useState, useEffect } from 'react'
import { getLoggedInStudent, isUserLoggedIn } from '../utils/auth'
import { registrationsApi, eventsApi } from '../services/api'
import './RegistrationModal.css'

function RegistrationModal({
  isOpen,
  onClose,
  clubName = '',
  eventName = '',
  eventId = null,
  postId = null,
  registrationType = 'single', // 'single' | 'team' | 'ticket' | 'volunteer'
  isClosed = false,
  onOpenLogin
}) {
  const loggedInStudent = getLoggedInStudent()
  const authenticated = isUserLoggedIn()

  // Dynamic registration form type determination
  const normalizedType = (() => {
    const t = (registrationType || '').toLowerCase()
    if (t.includes('team') || t.includes('group')) return 'team'
    if (t.includes('ticket') || t.includes('pass') || t.includes('buy')) return 'ticket'
    if (t.includes('volunteer')) return 'volunteer'
    return 'single'
  })()

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    rollNumber: '',
    email: '',
    year: '3rd Year',
    className: 'B.Sc Computer Science',
    phone: '',
    message: '',
    teamName: '',
    ticketCount: 1,
    passCategory: 'Standard All-Access Pass (₹150)',
    agreedToTerms: false
  })

  // Dynamic Team Members list for Team Registration
  const [teamMembers, setTeamMembers] = useState([
    { id: 1, name: '', rollNumber: '', className: '', role: 'Player 2' },
    { id: 2, name: '', rollNumber: '', className: '', role: 'Player 3' },
    { id: 3, name: '', rollNumber: '', className: '', role: 'Player 4' }
  ])

  // Sync logged in student info
  useEffect(() => {
    if (loggedInStudent) {
      setFormData((prev) => ({
        ...prev,
        name: loggedInStudent.name || prev.name,
        rollNumber: loggedInStudent.rollNumber || prev.rollNumber,
        email: loggedInStudent.email || prev.email,
        year: loggedInStudent.year || prev.year,
        className: loggedInStudent.course || prev.className
      }))
    }
  }, [isOpen])

  if (!isOpen) return null

  // If user is guest and attempts to register
  if (!authenticated) {
    return (
      <div className="registration-overlay fade-in" onClick={onClose}>
        <div className="registration-modal auth-warning-modal pop-in" onClick={(e) => e.stopPropagation()}>
          <button className="registration-close" onClick={onClose}>✕</button>
          <div className="registration-header text-center">
            <span className="registration-icon">🔒</span>
            <h2>Login Required to Register</h2>
            <p>You need a Fergusson College student account to participate in events and register teams.</p>
          </div>
          <div className="guest-action-card">
            <p>Please log in with your college credentials to complete your registration.</p>
            <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
              <button
                type="button"
                className="registration-submit"
                style={{ flex: 1 }}
                onClick={() => {
                  onClose()
                  if (onOpenLogin) onOpenLogin()
                }}
              >
                Sign In Now ➔
              </button>
              <button type="button" className="reg-cancel-btn" onClick={onClose}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // If registrations are marked as full/closed by Admin
  if (isClosed) {
    return (
      <div className="registration-overlay fade-in" onClick={onClose}>
        <div className="registration-modal pop-in" onClick={(e) => e.stopPropagation()}>
          <button className="registration-close" onClick={onClose}>✕</button>
          <div className="registration-header text-center">
            <span className="registration-icon" style={{ background: '#fee2e2' }}>🚫</span>
            <h2 style={{ color: '#dc2626' }}>Registrations Full / Closed</h2>
            <p><strong>{eventName}</strong> ({clubName})</p>
          </div>
          <div className="registration-closed-notice">
            <p>
              ⚠️ All available participation slots for this event are currently filled, or registrations have been closed by the <strong>{clubName}</strong> administration.
            </p>
            <p>
              Please stay tuned to the club feed for spot-round updates or volunteer calls!
            </p>
            <button type="button" className="registration-submit" onClick={onClose} style={{ background: '#64748b', marginTop: '14px' }}>
              Close Window
            </button>
          </div>
        </div>
      </div>
    )
  }

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const handleMemberChange = (id, field, value) => {
    setTeamMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [field]: value } : m))
    )
  }

  const handleAddMember = () => {
    if (teamMembers.length >= 10) {
      alert('Maximum 10 team members allowed.')
      return
    }
    const newId = Date.now()
    setTeamMembers((prev) => [
      ...prev,
      { id: newId, name: '', rollNumber: '', className: '', role: `Player ${prev.length + 2}` }
    ])
  }

  const handleRemoveMember = (id) => {
    if (teamMembers.length <= 1) {
      alert('A team registration requires at least 1 teammate besides the captain.')
      return
    }
    setTeamMembers((prev) => prev.filter((m) => m.id !== id))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    // Validation
    if (!formData.name.trim() || !formData.rollNumber.trim() || !formData.email.trim()) {
      alert('Please fill in your primary details (Name, Roll Number, College Email).')
      return
    }

    if (normalizedType === 'team') {
      if (!formData.teamName.trim()) {
        alert('Please provide a Team Name.')
        return
      }
      const invalidMembers = teamMembers.filter((m) => !m.name.trim() || !m.rollNumber.trim())
      if (invalidMembers.length > 0) {
        alert('Please fill in all team members with Name, Roll Number and Class details.')
        return
      }
    }

    // Try backend registration via eventId, postId, or matched event
    const isMongoId = (id) => typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id)
    const payload = {
      name: formData.name.trim(),
      rollNumber: formData.rollNumber.trim().toUpperCase(),
      email: formData.email.trim(),
      year: formData.year,
      division: formData.className.trim(),
      className: formData.className.trim(),
      phone: formData.phone.trim(),
      message: formData.message.trim(),
      registrationType: normalizedType,
      ...(normalizedType === 'team'
        ? { teamName: formData.teamName.trim(), teamMembers }
        : {}),
      ...(normalizedType === 'ticket'
        ? { ticketCount: Number(formData.ticketCount), passCategory: formData.passCategory }
        : {})
    }

    let backendSuccess = false
    let targetEventId = isMongoId(eventId) ? eventId : null
    const targetPostId = isMongoId(postId) ? postId : null

    if (!targetEventId && !targetPostId && eventName) {
      try {
        const allEvents = await eventsApi.getAll()
        if (Array.isArray(allEvents)) {
          const normalizedEvent = eventName.trim().toLowerCase()
          const normalizedClub = clubName?.trim().toLowerCase()
          const matched = allEvents.find((ev) => {
            const sameTitle = ev.title?.trim().toLowerCase() === normalizedEvent
            if (!sameTitle) return false
            if (!normalizedClub) return true
            return !ev.clubId?.name || ev.clubId.name.trim().toLowerCase() === normalizedClub
          })
          if (matched) {
            targetEventId = matched._id
          }
        }
      } catch (err) {
        console.warn('Could not query events list for registration:', err)
      }
    }

    if (targetEventId) {
      try {
        await registrationsApi.register(targetEventId, payload)
        backendSuccess = true
      } catch (err) {
        alert(err?.message || 'Registration failed.')
        return
      }
    } else if (targetPostId) {
      try {
        await registrationsApi.registerForPost(targetPostId, payload)
        backendSuccess = true
      } catch (err) {
        alert(err?.message || 'Registration failed.')
        return
      }
    }

    if (!backendSuccess) {
      const savedRegistrations = JSON.parse(
        localStorage.getItem('hivex-registrations') || '[]'
      )

      const newRegistration = {
        id: Date.now(),
        clubName: clubName || 'Campus Club',
        eventName: eventName || 'Campus Event',
        registrationType: normalizedType,
        status: 'pending',
        submittedAt: new Date().toISOString(),
        name: formData.name.trim(),
        rollNumber: formData.rollNumber.trim().toUpperCase(),
        email: formData.email.trim(),
        year: formData.year,
        className: formData.className.trim(),
        phone: formData.phone.trim(),
        message: formData.message.trim(),
        teamName: normalizedType === 'team' ? formData.teamName.trim() : null,
        teamMembers: normalizedType === 'team' ? teamMembers : null,
        ticketCount: normalizedType === 'ticket' ? Number(formData.ticketCount) : null,
        passCategory: normalizedType === 'ticket' ? formData.passCategory : null,
        paymentMode: normalizedType === 'ticket' ? 'In-Person Cash/UPI (Pending Verification)' : null
      }

      savedRegistrations.unshift(newRegistration)
      localStorage.setItem('hivex-registrations', JSON.stringify(savedRegistrations))
    }

    // Notify listeners
    window.dispatchEvent(new Event('hivex-registration-submitted'))
    window.dispatchEvent(new Event('hivex-notifications-updated'))

    // Success alert with detailed feedback
    if (normalizedType === 'team') {
      alert(`🎉 Team "${formData.teamName}" registered successfully for ${eventName}!\nYour submission has been sent to the ${clubName} admin for approval.`)
    } else if (normalizedType === 'ticket') {
      alert(`🎟️ Ticket reservation received for ${eventName}!\nPlease meet the Fest / Club Admin at the Gymkhana Counter / SAC Room 102 to complete payment and collect your pass.`)
    } else if (normalizedType === 'volunteer') {
      alert(`🤝 Volunteer application submitted for ${eventName}!\nYour registration has been sent for admin review.`)
    } else {
      alert(`✅ Participation registered successfully for ${eventName}!\nYour entry has been sent to ${clubName} admin for approval.`)
    }

    onClose()
  }

  return (
    <div className="registration-overlay fade-in" onClick={onClose}>
      <div className="registration-modal pop-in" onClick={(e) => e.stopPropagation()}>
        <button className="registration-close" onClick={onClose} aria-label="Close">
          ✕
        </button>

        {/* HEADER */}
        <div className="registration-header">
          <span className="registration-icon">
            {normalizedType === 'team'
              ? '👥'
              : normalizedType === 'ticket'
              ? '🎟️'
              : normalizedType === 'volunteer'
              ? '🤝'
              : '📝'}
          </span>
          <h2>
            {normalizedType === 'team'
              ? 'Team Registration Form'
              : normalizedType === 'ticket'
              ? 'Fest Ticket & Pass Booking'
              : normalizedType === 'volunteer'
              ? 'Volunteer Application Form'
              : 'Individual Participation Form'}
          </h2>
          <p className="reg-event-title">{eventName || 'Campus Competition / Event'}</p>
          {clubName && <span className="registration-club">🏛️ Organized by: {clubName}</span>}
        </div>

        <form className="registration-form" onSubmit={handleSubmit}>

          {/* ═════════ 1. TICKETED EVENT SPECIFIC BANNER ═════════ */}
          {normalizedType === 'ticket' && (
            <div className="in-person-payment-guide-box">
              <div className="guide-header">
                <span className="guide-icon">💡</span>
                <strong>How to Get & Pay for Your Ticket:</strong>
              </div>
              <ul className="guide-steps">
                <li>
                  <strong>1. Reserve Online:</strong> Fill this form to reserve your ticket spot.
                </li>
                <li>
                  <strong>2. In-Person Payment:</strong> Meet the Club / Fest Admin Desk at <strong>Gymkhana Office or SAC Room 102</strong>.
                </li>
                <li>
                  <strong>3. Multiple Payment Modes:</strong> Pay via <strong>Cash, UPI (GPay / PhonePe / Paytm QR), or College Counter</strong>.
                </li>
                <li>
                  <strong>4. Collect Stamped Ticket:</strong> Show your College Student ID to collect your physical entry wristband & hologram ticket!
                </li>
              </ul>
            </div>
          )}

          {/* ═════════ 2. TEAM REGISTRATION: TEAM NAME ═════════ */}
          {normalizedType === 'team' && (
            <div className="reg-section-block">
              <h3 className="reg-section-title">🏆 Team Details</h3>
              <div className="reg-input-group">
                <label htmlFor="teamName">Official Team Name *</label>
                <input
                  id="teamName"
                  name="teamName"
                  type="text"
                  required
                  placeholder="e.g. Fergusson Strikers / CyberKnights"
                  value={formData.teamName}
                  onChange={handleInputChange}
                />
              </div>
            </div>
          )}

          {/* ═════════ 3. PRIMARY PARTICIPANT / CAPTAIN DETAILS ═════════ */}
          <div className="reg-section-block">
            <h3 className="reg-section-title">
              {normalizedType === 'team' ? '👑 Team Leader / Captain Details' : '👤 Student Information'}
            </h3>

            <div className="reg-form-grid-2">
              <div className="reg-input-group">
                <label htmlFor="name">Full Name *</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  placeholder="Student Full Name"
                  value={formData.name}
                  onChange={handleInputChange}
                />
              </div>

              <div className="reg-input-group">
                <label htmlFor="rollNumber">Roll No / Student ID *</label>
                <input
                  id="rollNumber"
                  name="rollNumber"
                  type="text"
                  required
                  placeholder="e.g. FC2024CS101"
                  value={formData.rollNumber}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="reg-form-grid-2">
              <div className="reg-input-group">
                <label htmlFor="email">College Email *</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder="student@fergusson.edu"
                  value={formData.email}
                  onChange={handleInputChange}
                />
              </div>

              <div className="reg-input-group">
                <label htmlFor="phone">Contact Number / WhatsApp *</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  placeholder="e.g. +91 9876543210"
                  value={formData.phone}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="reg-form-grid-2">
              <div className="reg-input-group">
                <label htmlFor="year">Academic Year *</label>
                <select id="year" name="year" value={formData.year} onChange={handleInputChange}>
                  <option value="First Year">First Year (FY)</option>
                  <option value="Second Year">Second Year (SY)</option>
                  <option value="Third Year">Third Year (TY)</option>
                  <option value="Final Year">Final Year / Post-Grad</option>
                </select>
              </div>

              <div className="reg-input-group">
                <label htmlFor="className">Class & Division *</label>
                <input
                  id="className"
                  name="className"
                  type="text"
                  required
                  placeholder="e.g. B.Sc CS Div A / B.A Eco"
                  value={formData.className}
                  onChange={handleInputChange}
                />
              </div>
            </div>
          </div>

          {/* ═════════ 4. TEAM MEMBERS LIST (ONLY FOR TEAM REGISTRATIONS) ═════════ */}
          {normalizedType === 'team' && (
            <div className="reg-section-block">
              <div className="team-members-header">
                <h3 className="reg-section-title">👥 Team Members List & Class Details</h3>
                <span className="member-counter">{teamMembers.length + 1} Total Players</span>
              </div>
              <p className="team-instruction-text">
                Please enter each team member's full name, college roll number, and class details for official admin approval.
              </p>

              <div className="team-members-list">
                {teamMembers.map((member, index) => (
                  <div key={member.id} className="team-member-row">
                    <div className="member-index-badge">#{index + 2}</div>
                    
                    <div className="member-field-item">
                      <label>Teammate Name *</label>
                      <input
                        type="text"
                        placeholder="Teammate Full Name"
                        required
                        value={member.name}
                        onChange={(e) => handleMemberChange(member.id, 'name', e.target.value)}
                      />
                    </div>

                    <div className="member-field-item">
                      <label>Roll Number *</label>
                      <input
                        type="text"
                        placeholder="e.g. FC2024CS105"
                        required
                        value={member.rollNumber}
                        onChange={(e) => handleMemberChange(member.id, 'rollNumber', e.target.value)}
                      />
                    </div>

                    <div className="member-field-item">
                      <label>Class & Div *</label>
                      <input
                        type="text"
                        placeholder="e.g. SY B.Sc Div B"
                        required
                        value={member.className}
                        onChange={(e) => handleMemberChange(member.id, 'className', e.target.value)}
                      />
                    </div>

                    <button
                      type="button"
                      className="remove-member-btn"
                      onClick={() => handleRemoveMember(member.id)}
                      title="Remove Member"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="add-member-btn"
                onClick={handleAddMember}
              >
                ➕ Add Another Team Member
              </button>
            </div>
          )}

          {/* ═════════ 5. TICKET QUANTITY & TIER (FOR TICKETS) ═════════ */}
          {normalizedType === 'ticket' && (
            <div className="reg-section-block">
              <h3 className="reg-section-title">🎟️ Ticket Options</h3>
              <div className="reg-form-grid-2">
                <div className="reg-input-group">
                  <label htmlFor="passCategory">Pass Category</label>
                  <select
                    id="passCategory"
                    name="passCategory"
                    value={formData.passCategory}
                    onChange={handleInputChange}
                  >
                    <option value="Standard All-Access Pass (₹150)">Standard All-Access Fest Pass (₹150)</option>
                    <option value="Cultural Gala Night Pass (₹100)">Cultural Gala Night Pass (₹100)</option>
                    <option value="VIP Stage Front Pass (₹250)">VIP Stage Front Pass (₹250)</option>
                    <option value="Student Participant Pass (Free)">Student Participant Pass (Free with ID)</option>
                  </select>
                </div>

                <div className="reg-input-group">
                  <label htmlFor="ticketCount">Number of Passes</label>
                  <input
                    id="ticketCount"
                    name="ticketCount"
                    type="number"
                    min="1"
                    max="5"
                    value={formData.ticketCount}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ═════════ 6. ADDITIONAL NOTES ═════════ */}
          <div className="reg-input-group">
            <label htmlFor="message">Additional Notes / Remarks for Club Admin</label>
            <textarea
              id="message"
              name="message"
              rows="2"
              placeholder="Any prior experience, dietary preference, or specific requests..."
              value={formData.message}
              onChange={handleInputChange}
            />
          </div>

          {/* CONFIRMATION CHECK */}
          <div className="confirmation-checkbox-wrap">
            <label>
              <input
                type="checkbox"
                name="agreedToTerms"
                checked={formData.agreedToTerms}
                onChange={handleInputChange}
                required
              />
              <span>
                I confirm that the details provided are accurate and I agree to adhere to Fergusson College event guidelines.
              </span>
            </label>
          </div>

          <div className="reg-modal-actions">
            <button type="submit" className="registration-submit">
              {normalizedType === 'team'
                ? '🚀 Confirm & Submit Team Registration'
                : normalizedType === 'ticket'
                ? '🎟️ Confirm & Reserve Ticket'
                : normalizedType === 'volunteer'
                ? '🤝 Confirm Volunteer Registration'
                : '✓ Confirm Participation'}
            </button>
            <button type="button" className="reg-cancel-btn" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default RegistrationModal