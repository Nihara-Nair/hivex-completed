import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { clubsApi, rsvpsApi, registrationsApi } from '../services/api'
import { isUserLoggedIn, getLoggedInStudent, logoutStudent } from '../utils/auth'
import './ProfileModal.css'

function ProfileModal({
  isOpen,
  onClose,
  onOpenRegistrations,
  onOpenRsvps,
  onOpenSaved,
  onOpenPreferences
}) {
  const navigate = useNavigate()

  const [student, setStudent] = useState(() => {
    return getLoggedInStudent() || {
      name: 'Current Student',
      email: 'student@hivex.local',
      username: 'student',
      course: 'Computer Science',
      graduationYear: '2027'
    }
  })

  const [stats, setStats] = useState({
    joinedClubs: 0,
    registrations: 0,
    rsvps: 0
  })

  useEffect(() => {
    if (!isOpen) return

    const current = getLoggedInStudent()
    if (current) {
      setStudent(current)
    }

    if (isUserLoggedIn()) {
      Promise.allSettled([
        clubsApi.getMyClubs(),
        rsvpsApi.getMy(),
        registrationsApi.getMy()
      ]).then(([myClubs, myRsvps, myRegs]) => {
        setStats({
          joinedClubs: myClubs.status === 'fulfilled' && Array.isArray(myClubs.value) ? myClubs.value.length : 0,
          rsvps: myRsvps.status === 'fulfilled' && Array.isArray(myRsvps.value) ? myRsvps.value.length : 0,
          registrations: myRegs.status === 'fulfilled' && Array.isArray(myRegs.value) ? myRegs.value.length : 0
        })
      })
    }
  }, [isOpen])

  if (!isOpen) return null

  const studentName = student.name || 'Current Student'
  const avatarLetter = studentName.trim().charAt(0).toUpperCase()
  const username = student.username || student.email?.split('@')[0] || 'student'
  const course = student.course || 'Computer Science'
  const graduationYear = student.graduationYear || '2027'

  const handleLogout = () => {
    logoutStudent()
    onClose()
    navigate('/login')
  }

  return (
    <div className="modal-backdrop fade-in" onClick={onClose}>
      <div
        className="modal-content profile-modal pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="modal-header">
          <div className="modal-title">
            <span className="modal-badge">
              👤 Student Profile
            </span>
            <h2>My HiveX Profile</h2>
          </div>

          <button
            className="modal-close-btn"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="modal-body">
          {/* PROFILE HEADER */}
          <div className="profile-header-card">
            <div className="profile-large-avatar">
              {student.profileImage ? (
                <img
                  src={student.profileImage}
                  alt={student.name || 'Profile'}
                  className="profile-modal-image"
                />
              ) : (
                <span className="avatar-letter">
                  {avatarLetter}
                </span>
              )}
            </div>

            <div className="profile-user-details">
              <h3>{studentName}</h3>
              <p className="profile-handle">
                @{username} • {course} '{String(graduationYear).slice(-2)}
              </p>

              <div className="profile-membership-tags">
                {stats.joinedClubs > 0 ? (
                  <span className="member-pill">
                    🎪 {stats.joinedClubs} Club{stats.joinedClubs !== 1 ? 's' : ''} Joined
                  </span>
                ) : (
                  <span className="member-pill">
                    🌱 New HiveX Member
                  </span>
                )}

                <span className="member-pill">
                  🐝 HiveX Student ({student.role || 'student'})
                </span>
              </div>
            </div>
          </div>

          {/* PROFILE STATS */}
          <div className="profile-stats-row">
            <div className="stat-box">
              <span className="stat-num">{stats.rsvps}</span>
              <span className="stat-label">Events / RSVPs</span>
            </div>

            <div className="stat-box">
              <span className="stat-num">{stats.joinedClubs}</span>
              <span className="stat-label">Clubs Joined</span>
            </div>

            <div className="stat-box">
              <span className="stat-num">{stats.registrations}</span>
              <span className="stat-label">Registrations</span>
            </div>
          </div>

          <button
            className="profile-full-page-btn"
            onClick={() => {
              onClose()
              navigate('/profile')
            }}
          >
            👤 View Full Profile
          </button>

          {/* PROFILE OPTIONS */}
          <div className="profile-menu-options">
            <button
              className="profile-opt-btn"
              onClick={onOpenRegistrations}
            >
              <span>📋 My Registrations</span>
              <span>➔</span>
            </button>

            <button
              className="profile-opt-btn"
              onClick={onOpenRsvps}
            >
              <span>🎟️ My Booked Tickets / RSVPs</span>
              <span>➔</span>
            </button>

            <button
              className="profile-opt-btn"
              onClick={onOpenSaved}
            >
              <span>⭐ Saved Events & Announcements</span>
              <span>➔</span>
            </button>

            {student.role === 'super-admin' && (
              <button
                className="profile-opt-btn"
                style={{ background: '#fef3c7', borderColor: '#d97706' }}
                onClick={() => {
                  onClose()
                  navigate('/super-admin')
                }}
              >
                <span style={{ fontWeight: '800', color: '#92400e' }}>
                  👑 Super Admin Portal
                </span>
                <span>➔</span>
              </button>
            )}

            {(student.role === 'club-admin' || student.role === 'super-admin') && (
              <button
                className="profile-opt-btn"
                style={{ background: '#e0e7ff', borderColor: '#4f46e5' }}
                onClick={() => {
                  onClose()
                  navigate('/club-admin')
                }}
              >
                <span style={{ fontWeight: '800', color: '#3730a3' }}>
                  🛡️ Club Admin Portal
                </span>
                <span>➔</span>
              </button>
            )}

            <button
              className="profile-opt-btn"
              onClick={onOpenPreferences}
            >
              <span>⚙️ Account & Notification Preferences</span>
              <span>➔</span>
            </button>

            {isUserLoggedIn() && (
              <button
                className="profile-opt-btn"
                style={{ color: '#dc2626' }}
                onClick={handleLogout}
              >
                <span>🚪 Sign Out</span>
                <span>➔</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProfileModal