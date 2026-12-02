import { useNavigate } from 'react-router-dom'
import './LoginRequiredModal.css'

function LoginRequiredModal({
  isOpen,
  onClose,
  actionName = 'participate or register',
  customTitle
}) {
  const navigate = useNavigate()

  if (!isOpen) return null

  const handleGoToLogin = () => {
    onClose()
    navigate('/login')
  }

  const handleGoToRegister = () => {
    onClose()
    navigate('/register')
  }

  return (
    <div className="auth-gate-overlay fade-in" onClick={onClose}>
      <div
        className="auth-gate-modal pop-in"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <button
          className="auth-gate-close"
          onClick={onClose}
          aria-label="Close modal"
        >
          ✕
        </button>

        <div className="auth-gate-icon-wrap">
          <div className="auth-gate-badge">
            <span className="auth-gate-emoji">🔐</span>
          </div>
        </div>

        <div className="auth-gate-header">
          <h2>{customTitle || 'Login to Continue'}</h2>
          <p className="auth-gate-subtitle">
            Guest access is read-only. Please log in with your Fergusson College student account to <strong>{actionName}</strong>.
          </p>
        </div>

        <div className="auth-gate-perks">
          <div className="auth-perk-item">
            <span>🎟️</span>
            <div>
              <strong>Event & Fest Participation</strong>
              <small>Register individually or with your sports/academic team</small>
            </div>
          </div>
          <div className="auth-perk-item">
            <span>🏛️</span>
            <div>
              <strong>Club Memberships & Badges</strong>
              <small>Join college clubs, receive verified certificates and RSVPs</small>
            </div>
          </div>
          <div className="auth-perk-item">
            <span>🔎</span>
            <div>
              <strong>Lost & Found + Wellness Journal</strong>
              <small>Post notices across campus & keep private daily reflections</small>
            </div>
          </div>
        </div>

        <div className="auth-gate-demo-hint">
          <span>⚡ <strong>Demo Account:</strong> <code>student@fergusson.edu</code> | Pass: <code>Student@123</code></span>
        </div>

        <div className="auth-gate-actions">
          <button
            className="auth-gate-btn-primary"
            onClick={handleGoToLogin}
          >
            🔑 Sign In to Student Account ➔
          </button>
          
          <button
            className="auth-gate-btn-secondary"
            onClick={handleGoToRegister}
          >
            📝 Create New Account
          </button>
        </div>

        <button className="auth-gate-skip-btn" onClick={onClose}>
          Continue browsing as Guest
        </button>
      </div>
    </div>
  )
}

export default LoginRequiredModal
