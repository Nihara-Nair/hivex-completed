import { useEffect, useState } from 'react'
import './PreferencesModal.css'

function PreferencesModal({
  isOpen,
  onClose
}) {
  const [preferences, setPreferences] = useState({
    clubAnnouncements: true,
    eventReminders: true,
    registrationUpdates: true,
    clubReplies: true,
    profileVisibility: true
  })

  useEffect(() => {
    if (!isOpen) return

    try {
      const savedPreferences = JSON.parse(
        localStorage.getItem('hivex-preferences') || 'null'
      )

      if (savedPreferences) {
        setPreferences({
          clubAnnouncements:
            savedPreferences.clubAnnouncements ?? true,

          eventReminders:
            savedPreferences.eventReminders ?? true,

          registrationUpdates:
            savedPreferences.registrationUpdates ?? true,

          clubReplies:
            savedPreferences.clubReplies ?? true,

          profileVisibility:
            savedPreferences.profileVisibility ?? true
        })
      }
    } catch {
      // Keep default preferences
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleToggle = (setting) => {
    setPreferences((previous) => ({
      ...previous,
      [setting]: !previous[setting]
    }))
  }

  const handleSave = () => {
    localStorage.setItem(
      'hivex-preferences',
      JSON.stringify(preferences)
    )

    alert('⚙️ Preferences saved successfully!')

    onClose()
  }

  const handleLogout = () => {
    localStorage.removeItem(
      'hivex-authenticated'
    )

    localStorage.removeItem(
      'hivex-current-student'
    )

    window.location.href = '/login'
  }

  return (
    <div
      className="modal-backdrop fade-in"
      onClick={onClose}
    >
      <div
        className="modal-content preferences-modal pop-in"
        onClick={(e) => e.stopPropagation()}
      >

        {/* HEADER */}

        <div className="modal-header">

          <div className="modal-title">

            <span className="modal-badge">
              ⚙️ SETTINGS
            </span>

            <h2>
              Account & Notification Preferences
            </h2>

          </div>

          <button
            className="modal-close-btn"
            onClick={onClose}
          >
            ✕
          </button>

        </div>


        {/* BODY */}

        <div className="modal-body">

          {/* NOTIFICATIONS */}

          <section className="preferences-section">

            <div className="preferences-section-heading">

              <div className="preferences-section-icon">
                🔔
              </div>

              <div>
                <h3>Notifications</h3>

                <p>
                  Choose which HiveX updates you want to receive.
                </p>
              </div>

            </div>


            <div className="preference-list">

              <PreferenceToggle
                label="Club announcements"
                description="Get notified when clubs publish announcements."
                checked={preferences.clubAnnouncements}
                onChange={() =>
                  handleToggle('clubAnnouncements')
                }
              />

              <PreferenceToggle
                label="Event reminders"
                description="Receive reminders about upcoming events."
                checked={preferences.eventReminders}
                onChange={() =>
                  handleToggle('eventReminders')
                }
              />

              <PreferenceToggle
                label="Registration updates"
                description="Know when your club registration is approved or rejected."
                checked={preferences.registrationUpdates}
                onChange={() =>
                  handleToggle('registrationUpdates')
                }
              />

              <PreferenceToggle
                label="Club replies"
                description="Get notified when a club replies to your question."
                checked={preferences.clubReplies}
                onChange={() =>
                  handleToggle('clubReplies')
                }
              />

            </div>

          </section>


          {/* PRIVACY */}

          <section className="preferences-section">

            <div className="preferences-section-heading">

              <div className="preferences-section-icon">
                🔒
              </div>

              <div>
                <h3>Privacy</h3>

                <p>
                  Control how your profile appears on HiveX.
                </p>
              </div>

            </div>


            <div className="preference-list">

              <PreferenceToggle
                label="Show my profile to students"
                description="Allow other HiveX students to see your basic profile information."
                checked={preferences.profileVisibility}
                onChange={() =>
                  handleToggle('profileVisibility')
                }
              />

            </div>

          </section>


          {/* ACCOUNT / LOGOUT */}

          <section className="preferences-section preferences-logout-section">

            <div className="preferences-section-heading">

              <div className="preferences-section-icon">
                🚪
              </div>

              <div>
                <h3>Account</h3>

                <p>
                  Sign out of your HiveX student account.
                </p>
              </div>

            </div>


            <button
              className="preferences-logout-btn"
              onClick={handleLogout}
            >
              🚪 Logout
            </button>

          </section>


          {/* SAVE */}

          <div className="preferences-actions">

            <button
              className="preferences-cancel-btn"
              onClick={onClose}
            >
              Cancel
            </button>

            <button
              className="preferences-save-btn"
              onClick={handleSave}
            >
              ✓ Save Preferences
            </button>

          </div>

        </div>

      </div>
    </div>
  )
}


/* Reusable Toggle */

function PreferenceToggle({
  label,
  description,
  checked,
  onChange
}) {
  return (
    <div className="preference-row">

      <div className="preference-text">

        <h4>
          {label}
        </h4>

        <p>
          {description}
        </p>

      </div>


      <button
        type="button"
        className={`preference-toggle ${
          checked ? 'active' : ''
        }`}
        onClick={onChange}
        aria-pressed={checked}
        aria-label={`Toggle ${label}`}
      >
        <span className="preference-toggle-knob" />
      </button>

    </div>
  )
}

export default PreferencesModal