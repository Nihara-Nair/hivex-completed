import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import CertificateModal from '../components/CertificateModal'
import { usersApi, clubsApi, rsvpsApi, registrationsApi, savedItemsApi, queriesApi } from '../services/api'
import { isUserLoggedIn, logoutStudent } from '../utils/auth'
import './StudentProfile.css'

function StudentProfile() {
  const navigate = useNavigate()
  const [selectedCert, setSelectedCert] = useState(null)
  const [loading, setLoading] = useState(false)
  const [saveLoading, setSaveLoading] = useState(false)

  const [student, setStudent] = useState(() => {
    try {
      const savedStudent = localStorage.getItem('hivex-current-student')
      if (savedStudent) {
        return JSON.parse(savedStudent)
      }
    } catch {
      // Use default student information
    }

    return {
      name: 'Current Student',
      email: 'student@hivex.local',
      username: 'student',
      course: 'Computer Science',
      graduationYear: '2027',
      bio: '',
      profileImage: ''
    }
  })

  const [myQueries, setMyQueries] = useState([])
  const [myJoinedClubs, setMyJoinedClubs] = useState([])
  const [myJoinRequests, setMyJoinRequests] = useState([])

  useEffect(() => {
    if (!isUserLoggedIn()) return
    queriesApi
      .getMy()
      .then((list) => Array.isArray(list) && setMyQueries(list))
      .catch(() => {})
    clubsApi
      .getMyJoinRequests()
      .then((list) => Array.isArray(list) && setMyJoinRequests(list))
      .catch(() => {})
  }, [])

  const [isEditing, setIsEditing] = useState(false)

  const [editData, setEditData] = useState({
    name: student.name || '',
    username: student.username || '',
    course: student.course || '',
    graduationYear: student.graduationYear || '',
    bio: student.bio || '',
    profileImage: student.profileImage || ''
  })

  const [stats, setStats] = useState({
    joinedClubsCount: 0,
    rsvpsCount: 0,
    registrationsCount: 0,
    savedPostsCount: 0
  })

  // Load backend profile & live counts on mount
  useEffect(() => {
    const fetchProfileAndStats = async () => {
      if (!isUserLoggedIn()) return

      try {
        setLoading(true)
        const profile = await usersApi.getProfile()
        if (profile) {
          const formatted = {
            ...profile,
            id: profile._id,
            username: profile.email?.split('@')[0] || 'student'
          }
          setStudent(formatted)
          setEditData({
            name: formatted.name || '',
            username: formatted.username || '',
            course: formatted.course || '',
            graduationYear: formatted.graduationYear || '',
            bio: formatted.bio || '',
            profileImage: formatted.profileImage || ''
          })
          localStorage.setItem('hivex-current-student', JSON.stringify(formatted))
        }

        // Fetch user activity counts in parallel
        const [myClubs, myRsvps, myRegs, mySaved] = await Promise.allSettled([
          clubsApi.getMyClubs(),
          rsvpsApi.getMy(),
          registrationsApi.getMy(),
          savedItemsApi.getMy()
        ])

        setMyJoinedClubs(
          myClubs.status === 'fulfilled' && Array.isArray(myClubs.value) ? myClubs.value : []
        )

        setStats({
          joinedClubsCount: myClubs.status === 'fulfilled' && Array.isArray(myClubs.value) ? myClubs.value.length : 0,
          rsvpsCount: myRsvps.status === 'fulfilled' && Array.isArray(myRsvps.value) ? myRsvps.value.length : 0,
          registrationsCount: myRegs.status === 'fulfilled' && Array.isArray(myRegs.value) ? myRegs.value.length : 0,
          savedPostsCount: mySaved.status === 'fulfilled' && Array.isArray(mySaved.value) ? mySaved.value.length : 0
        })
      } catch (err) {
        console.error('Failed to load profile from backend:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchProfileAndStats()
  }, [])

  const avatarLetter = (student.name || 'S')
    .trim()
    .charAt(0)
    .toUpperCase()

  const handleEditChange = (e) => {
    const { name, value } = e.target

    setEditData((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  const handleProfileImageChange = (e) => {
    const file = e.target.files?.[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file.')
      return
    }

    if (file.size > 8 * 1024 * 1024) {
      alert('Profile picture must be smaller than 8 MB.')
      return
    }

    // Shrink to a small JPEG so it saves quickly and fits request limits
    const reader = new FileReader()

    reader.onerror = () => alert('Could not read the image. Please try another one.')
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => alert('Could not load the image. Please try another one.')
      img.onload = () => {
        const MAX = 400
        const scale = Math.min(1, MAX / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

        setEditData((previous) => ({
          ...previous,
          profileImage: canvas.toDataURL('image/jpeg', 0.8)
        }))
      }
      img.src = reader.result
    }

    reader.readAsDataURL(file)
  }

  const handleRemoveProfileImage = () => {
    setEditData((previous) => ({
      ...previous,
      profileImage: ''
    }))
  }

  const handleSaveProfile = async () => {
    setSaveLoading(true)
    const updatePayload = {
      name: editData.name.trim() || student.name,
      course: editData.course.trim() || student.course,
      graduationYear: editData.graduationYear.trim() || student.graduationYear,
      bio: editData.bio.trim(),
      profileImage: editData.profileImage || ''
    }

    try {
      if (isUserLoggedIn()) {
        const response = await usersApi.updateProfile(updatePayload)
        const updated = response.user || response
        const formatted = {
          ...student,
          ...updated,
          id: updated._id || student.id,
          username: editData.username.trim() || student.username
        }
        setStudent(formatted)
        localStorage.setItem('hivex-current-student', JSON.stringify(formatted))
      } else {
        const updatedStudent = {
          ...student,
          ...updatePayload,
          username: editData.username.trim() || student.username
        }
        setStudent(updatedStudent)
        localStorage.setItem('hivex-current-student', JSON.stringify(updatedStudent))
      }

      window.dispatchEvent(new Event('hivex-auth-change'))
      setIsEditing(false)
      alert('Profile updated successfully! ✨')
    } catch (err) {
      alert(err.message || 'Failed to update profile.')
    } finally {
      setSaveLoading(false)
    }
  }

  const handleCancelEdit = () => {
    setEditData({
      name: student.name || '',
      username: student.username || '',
      course: student.course || '',
      graduationYear: student.graduationYear || '',
      bio: student.bio || '',
      profileImage: student.profileImage || ''
    })

    setIsEditing(false)
  }

  const handleLogout = () => {
    logoutStudent()
    navigate('/login')
  }

  return (
    <main className="student-profile-page">

      {/* BACK */}
      <div className="profile-page-top" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link to="/" className="profile-back-btn">
          ← Back to Home
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          style={{
            background: '#fee2e2',
            border: '2px solid #ef4444',
            color: '#dc2626',
            fontWeight: '700',
            borderRadius: 'var(--radius-md, 8px)',
            padding: '6px 14px',
            fontSize: '13px',
            cursor: 'pointer'
          }}
        >
          🚪 Sign Out
        </button>
      </div>

      {/* PROFILE HEADER */}
      <section className="student-profile-card">
        <div className="student-profile-main">
          <div className="student-profile-avatar">
            {student.profileImage ? (
              <img
                src={student.profileImage}
                alt={`${student.name || 'Student'} profile`}
                className="student-profile-image"
              />
            ) : (
              avatarLetter
            )}
          </div>

          <div className="student-profile-info">
            <h1>{student.name || 'Current Student'}</h1>
            <p className="student-profile-username">
              @{student.username || 'student'}
            </p>
            <p className="student-profile-course">
              🎓 {student.course || 'Computer Science'}
              {' • '}
              Class of {student.graduationYear || '2027'}
            </p>
            <p className="student-profile-email">
              ✉️ {student.email || 'student@hivex.local'}
            </p>
            {student.bio && (
              <p className="student-profile-bio">{student.bio}</p>
            )}
          </div>

          <button
            className="edit-profile-btn"
            onClick={() => setIsEditing(true)}
          >
            ✏️ Edit Profile
          </button>
        </div>

        {/* PROFILE STATS */}
        <div className="student-profile-stats">
          <div className="profile-stat">
            <strong>{stats.joinedClubsCount}</strong>
            <span>Clubs Joined</span>
          </div>

          <div className="profile-stat">
            <strong>{stats.rsvpsCount}</strong>
            <span>RSVPs</span>
          </div>

          <div className="profile-stat">
            <strong>{stats.registrationsCount}</strong>
            <span>Registrations</span>
          </div>

          <div className="profile-stat">
            <strong>{stats.savedPostsCount}</strong>
            <span>Saved Posts</span>
          </div>
        </div>
      </section>

      {/* PROFILE CONTENT */}
      <section className="profile-content-grid">

        {/* ABOUT */}
        <div className="profile-info-box">
          <div className="profile-box-heading">
            <span>👤</span>
            <h2>About Me</h2>
          </div>

          <div className="profile-details-list">
            <div>
              <span>Course</span>
              <strong>{student.course || 'Computer Science'}</strong>
            </div>

            <div>
              <span>Graduation Year</span>
              <strong>{student.graduationYear || '2027'}</strong>
            </div>

            <div>
              <span>Email</span>
              <strong>{student.email || 'student@hivex.local'}</strong>
            </div>

            <div>
              <span>HiveX Member</span>
              <strong>🐝 Student ({student.role || 'student'})</strong>
            </div>
          </div>
        </div>

        {/* ACTIVITY */}
        <div className="profile-info-box">
          <div className="profile-box-heading">
            <span>📊</span>
            <h2>My HiveX Activity</h2>
          </div>

          <div className="activity-list">
            <div className="activity-item">
              <span>🎪</span>
              <div>
                <strong>{stats.joinedClubsCount} Clubs</strong>
                <p>Communities you've joined</p>
              </div>
            </div>

            <div className="activity-item">
              <span>🎟️</span>
              <div>
                <strong>{stats.rsvpsCount} RSVPs</strong>
                <p>Events you've responded to</p>
              </div>
            </div>

            <div className="activity-item">
              <span>📋</span>
              <div>
                <strong>{stats.registrationsCount} Registrations</strong>
                <p>Club and event registrations</p>
              </div>
            </div>

            <div className="activity-item">
              <span>⭐</span>
              <div>
                <strong>{stats.savedPostsCount} Saved Posts</strong>
                <p>Announcements you've saved</p>
              </div>
            </div>
          </div>
        </div>

      </section>

      {/* MY CLUB MEMBERSHIPS & JOIN REQUESTS */}
      <section className="profile-main" style={{ maxWidth: '1100px', margin: '20px auto 0' }}>
        <div className="profile-info-box">
          <div className="profile-box-heading">
            <span>🎪</span>
            <h2>My Clubs & Join Requests</h2>
          </div>

          {myJoinedClubs.length === 0 && myJoinRequests.filter((r) => r.status !== 'accepted').length === 0 ? (
            <p style={{ opacity: 0.7 }}>
              You haven&apos;t joined any clubs yet. Explore <Link to="/clubs">All Campus Clubs</Link> to request membership.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '12px' }}>
              {myJoinedClubs.map((c) => (
                <div
                  key={c._id}
                  style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap'
                  }}
                >
                  <Link
                    to={`/clubs/${c.username || c._id}`}
                    style={{ textDecoration: 'none', color: 'inherit', fontWeight: 700 }}
                  >
                    {c.icon || '🎪'} {c.name}
                  </Link>
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: 700,
                      padding: '2px 10px',
                      borderRadius: '999px',
                      background: '#dcfce7',
                      color: '#166534'
                    }}
                  >
                    ✓ Member
                  </span>
                </div>
              ))}

              {myJoinRequests
                .filter(
                  (r) =>
                    r.status !== 'accepted' &&
                    !myJoinedClubs.some((c) => c._id === (r.clubId?._id || r.clubId))
                )
                .map((r) => (
                  <div
                    key={r._id}
                    style={{
                      border: '1px solid #e5e7eb',
                      borderRadius: '12px',
                      padding: '12px 14px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap'
                    }}
                  >
                    <Link
                      to={`/clubs/${r.clubId?.username || r.clubId?._id || ''}`}
                      style={{ textDecoration: 'none', color: 'inherit', fontWeight: 700 }}
                    >
                      {r.clubId?.icon || '🎪'} {r.clubId?.name || 'Club'}
                    </Link>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        padding: '2px 10px',
                        borderRadius: '999px',
                        background: r.status === 'rejected' ? '#fee2e2' : '#fef3c7',
                        color: r.status === 'rejected' ? '#991b1b' : '#92400e'
                      }}
                    >
                      {r.status === 'rejected' ? '✕ Rejected' : '⏳ Pending Approval'}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>
      </section>

      {/* MY QUESTIONS TO CLUBS */}
      <section className="profile-main">
        <div className="profile-info-box">
          <div className="profile-box-heading">
            <span>💬</span>
            <h2>My Questions to Clubs</h2>
          </div>

          {myQueries.length === 0 ? (
            <p style={{ opacity: 0.7 }}>
              You haven&apos;t asked any club a question yet. Use &quot;Ask Club&quot; on a club page.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '12px' }}>
              {myQueries.map((q) => (
                <div
                  key={q._id}
                  style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    padding: '12px 14px'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '8px',
                      flexWrap: 'wrap',
                      marginBottom: '6px'
                    }}
                  >
                    <strong>
                      {q.clubId?.icon} {q.clubId?.name || 'Club'}
                    </strong>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        padding: '2px 10px',
                        borderRadius: '999px',
                        background: q.status === 'answered' ? '#dcfce7' : '#fef3c7',
                        color: q.status === 'answered' ? '#166534' : '#92400e'
                      }}
                    >
                      {q.status === 'answered' ? 'Answered' : 'Pending'}
                    </span>
                  </div>
                  <p style={{ margin: '0 0 6px' }}>❓ {q.question}</p>
                  {q.reply && (
                    <p style={{ margin: 0, color: '#166534' }}>💬 {q.reply}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ACHIEVEMENTS & CERTIFICATES */}
      {(() => {
        let certs = []
        try {
          const allCerts = JSON.parse(
            localStorage.getItem('hivex-student-certificates') || '{}'
          )
          certs = allCerts[student.email] || []
        } catch {
          certs = []
        }

        return (
          <section className="profile-main">
            <div className="profile-info-box">
              <div className="profile-box-heading">
                <span>🏅</span>
                <h2>Achievements & Certificates</h2>
              </div>

              {certs.length === 0 ? (
                <div style={{
                  textAlign: 'center',
                  padding: '28px 16px',
                  color: 'var(--text-muted)'
                }}>
                  <div style={{ fontSize: '36px', marginBottom: '10px' }}>🎖️</div>
                  <p style={{ fontWeight: '700', marginBottom: '6px' }}>No certificates yet</p>
                  <p style={{ fontSize: '13px' }}>
                    Participate in events, competitions and volunteer opportunities to earn certificates.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {certs.map((cert, idx) => (
                    <div
                      key={cert.certificateId || idx}
                      onClick={() => setSelectedCert(cert)}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '14px',
                        padding: '14px 16px',
                        background: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
                        border: '2px solid #D97706',
                        borderRadius: 'var(--radius-md)',
                        boxShadow: '2.5px 2.5px 0 #D97706',
                        cursor: 'pointer',
                        transition: 'transform 0.15s ease'
                      }}
                      title="Click to view and print official Fergusson College certificate"
                    >
                      <div style={{
                        fontSize: '28px',
                        flexShrink: 0,
                        lineHeight: 1
                      }}>
                        {cert.role === 'Winner' ? '🏆' :
                         cert.role === 'Runner Up' ? '🥈' :
                         cert.role === 'Volunteer' ? '🤝' : '🎖️'}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{
                          margin: '0 0 2px 0',
                          fontSize: '14px',
                          fontWeight: '800',
                          color: '#78350F'
                        }}>
                          {cert.awardType}
                        </p>
                        <p style={{
                          margin: '0 0 4px 0',
                          fontSize: '13px',
                          color: 'var(--text-dark)',
                          fontWeight: '600'
                        }}>
                          {cert.eventTitle}
                          {cert.clubName && ` · ${cert.clubName}`}
                          {cert.eventDate && ` · ${cert.eventDate}`}
                        </p>
                        {cert.remarks && (
                          <p style={{
                            margin: '0 0 4px 0',
                            fontSize: '12px',
                            color: 'var(--text-muted)',
                            fontStyle: 'italic'
                          }}>
                            "{cert.remarks}"
                          </p>
                        )}
                        <p style={{
                          margin: 0,
                          fontSize: '11px',
                          color: '#92400E',
                          fontFamily: 'monospace'
                        }}>
                          {cert.certificateId} • 📜 Click to View / Print Certificate
                        </p>
                      </div>
                      <div style={{
                        fontSize: '11px',
                        color: '#92400E',
                        fontWeight: '700',
                        flexShrink: 0,
                        background: '#FDE68A',
                        border: '1px solid #D97706',
                        borderRadius: '999px',
                        padding: '3px 10px',
                        whiteSpace: 'nowrap'
                      }}>
                        {cert.role}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )
      })()}

      {/* OFFICIAL CERTIFICATE PREVIEW MODAL */}
      {selectedCert && (
        <CertificateModal
          isOpen={!!selectedCert}
          mode="view"
          student={{
            name: student.name,
            rollNumber: student.rollNumber,
            email: student.email,
            role: selectedCert.role,
            certificateId: selectedCert.certificateId,
            certificateTitle: selectedCert.awardType,
            certifiedAt: selectedCert.issuedAt || selectedCert.certifiedAt,
            remarks: selectedCert.remarks
          }}
          eventData={{
            title: selectedCert.eventTitle,
            date: selectedCert.eventDate
          }}
          clubName={selectedCert.clubName}
          onClose={() => setSelectedCert(null)}
          onConfirmCertify={() => {}}
          onRevokeCertify={() => {}}
        />
      )}

      {/* EDIT PROFILE MODAL */}
      {isEditing && (
        <div
          className="profile-edit-overlay"
          onClick={handleCancelEdit}
        >
          <div
            className="profile-edit-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="profile-edit-header">
              <div>
                <span>✏️ EDIT PROFILE</span>
                <h2>Edit Your Profile</h2>
              </div>
              <button
                className="profile-edit-close"
                onClick={handleCancelEdit}
              >
                ✕
              </button>
            </div>

            <div className="profile-edit-form">

              {/* PROFILE PHOTO */}
              <div className="profile-photo-editor">
                <div className="profile-photo-preview">
                  {editData.profileImage ? (
                    <img
                      src={editData.profileImage}
                      alt="Profile preview"
                    />
                  ) : (
                    <span>{avatarLetter}</span>
                  )}
                </div>

                <div className="profile-photo-controls">
                  <h4>Profile Picture</h4>
                  <p>Upload a profile picture. Maximum size: 2 MB.</p>
                  <label className="profile-photo-upload-btn">
                    📸 Choose Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProfileImageChange}
                    />
                  </label>
                  {editData.profileImage && (
                    <button
                      type="button"
                      className="profile-photo-remove-btn"
                      onClick={handleRemoveProfileImage}
                    >
                      🗑️ Remove Photo
                    </button>
                  )}
                </div>
              </div>

              <label>
                Full Name
                <input
                  type="text"
                  name="name"
                  value={editData.name}
                  onChange={handleEditChange}
                  placeholder="Enter your name"
                />
              </label>

              <label>
                Username
                <input
                  type="text"
                  name="username"
                  value={editData.username}
                  onChange={handleEditChange}
                  placeholder="Enter username"
                />
              </label>

              <label>
                Course
                <input
                  type="text"
                  name="course"
                  value={editData.course}
                  onChange={handleEditChange}
                  placeholder="e.g. Computer Science"
                />
              </label>

              <label>
                Graduation Year
                <input
                  type="text"
                  name="graduationYear"
                  value={editData.graduationYear}
                  onChange={handleEditChange}
                  placeholder="e.g. 2027"
                />
              </label>

              <label>
                Bio
                <textarea
                  name="bio"
                  value={editData.bio}
                  onChange={handleEditChange}
                  placeholder="Tell your campus community a little about yourself..."
                  rows="4"
                />
              </label>

              <div className="profile-edit-actions">
                <button
                  className="profile-edit-cancel"
                  onClick={handleCancelEdit}
                  disabled={saveLoading}
                >
                  Cancel
                </button>

                <button
                  className="profile-edit-save"
                  onClick={handleSaveProfile}
                  disabled={saveLoading}
                >
                  {saveLoading ? 'Saving...' : '✓ Save Profile'}
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

    </main>
  )
}

export default StudentProfile