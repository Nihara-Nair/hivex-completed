import { Link, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { isUserLoggedIn, getLoggedInStudent, onAuthStateChange } from '../utils/auth'
import './Navbar.css'

function Navbar({ onToggleMenu, onOpenProfile }) {
  const navigate = useNavigate()
  const [isAuth, setIsAuth] = useState(isUserLoggedIn)
  const [student, setStudent] = useState(getLoggedInStudent)

  useEffect(() => {
    const cleanup = onAuthStateChange((authStatus, studentData) => {
      setIsAuth(authStatus)
      setStudent(studentData)
    })
    return cleanup
  }, [])

  const avatarLetter = (student?.name || 'S').trim().charAt(0).toUpperCase()

  return (
    <header className="navbar-header">
      <div className="navbar-container">

        {/* Left: Hamburger Menu */}
        <button
          className="menu-button"
          onClick={onToggleMenu}
          aria-label="Open navigation menu"
          title="Open menu"
        >
          <div className="hamburger-icon">
            <span className="bar long"></span>
            <span className="bar medium"></span>
            <span className="bar short"></span>
          </div>
        </button>

        {/* Center: Brand Title */}
        <div className="brand-section">
          <Link to="/" className="brand-logo">
            <span className="brand-hive">Hive</span>
            <span className="brand-x">X</span>
          </Link>
          <p className="brand-tagline">Fergusson College • Student Campus Hub</p>
        </div>

        {/* Right: Auth / Profile Button */}
        <div className="navbar-right-actions" style={{ justifySelf: 'end', display: 'flex', alignItems: 'center', gap: '10px' }}>
          {!isAuth ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Link
                to="/login"
                className="navbar-signin-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
                  color: '#1E293B',
                  border: '2px solid #1E293B',
                  borderRadius: 'var(--radius-md, 10px)',
                  padding: '7px 14px',
                  fontSize: '13px',
                  fontWeight: '800',
                  textDecoration: 'none',
                  boxShadow: '2px 2px 0px #1E293B',
                  transition: 'all 0.15s ease'
                }}
              >
                <span>🔑</span>
                <span>Sign In</span>
              </Link>
            </div>
          ) : (
            <button
              className="profile-button"
              onClick={onOpenProfile}
              aria-label="User Profile"
              title={student?.name || 'Student Profile'}
            >
              <div className="profile-avatar-circle">
                {student?.profileImage ? (
                  <img
                    src={student.profileImage}
                    alt={student.name || 'Profile'}
                    className="navbar-profile-image"
                  />
                ) : (
                  <span className="avatar-letter">{avatarLetter}</span>
                )}
              </div>
            </button>
          )}
        </div>

      </div>
    </header>
  )
}

export default Navbar