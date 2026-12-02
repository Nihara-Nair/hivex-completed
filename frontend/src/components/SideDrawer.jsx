import { useNavigate } from 'react-router-dom'
import { getLoggedInStudent, isUserLoggedIn } from '../utils/auth'
import './SideDrawer.css'

function SideDrawer({ isOpen, onClose, onOpenAbout, onOpenHelp, onOpenSocial }) {
  const navigate = useNavigate()
  const role = isUserLoggedIn() ? getLoggedInStudent()?.role : null
  const isSuperAdmin = role === 'super-admin'
  const isClubAdmin = role === 'club-admin' || isSuperAdmin

  if (!isOpen) return null

  const handleNav = (path) => {
    navigate(path)
    onClose()
  }

  return (
    <div
      className="drawer-backdrop fade-in"
      onClick={onClose}
    >
      <aside
        className="drawer-panel pop-in"
        onClick={(e) => e.stopPropagation()}
      >

        {/* HEADER */}
        <div className="drawer-header">
          <div className="drawer-brand">
            <h2>
              Hive
              <span className="brand-x">X</span>
            </h2>
            <p>Campus Directory & Hub</p>
          </div>

          <button
            className="drawer-close"
            onClick={onClose}
            aria-label="Close menu"
          >
            ✕
          </button>
        </div>


        {/* NAVIGATION */}
        <nav className="drawer-nav">

          {/* MAIN NAVIGATION */}
          <div className="nav-group">
            <span className="nav-group-title">MAIN NAVIGATION</span>

            <button
              className="nav-link-btn"
              onClick={() => handleNav('/')}
            >
              <span className="nav-icon">🏠</span>
              Home Feed
            </button>

            <button
              className="nav-link-btn"
              onClick={() => handleNav('/clubs')}
            >
              <span className="nav-icon">🎪</span>
              All Campus Clubs
            </button>
          </div>


          {/* POPULAR CATEGORIES */}
          <div className="nav-group">
            <span className="nav-group-title">POPULAR CATEGORIES</span>

            <div className="category-tags-grid">
              <span className="cat-chip sport">⚽ Sport & Fitness</span>
              <span className="cat-chip tech">💻 Tech & Coding</span>
              <span className="cat-chip culture">🎭 Culture & Drama</span>
              <span className="cat-chip music">🎵 Music & Arts</span>
              <span className="cat-chip science">🧪 E-Cell & Startups</span>
            </div>
          </div>


          {/* CAMPUS SERVICES */}
          <div className="nav-group">
            <span className="nav-group-title">CAMPUS SERVICES</span>

            <button
              className="nav-link-btn campus-service-link"
              onClick={() => handleNav('/lost-found')}
            >
              <span className="nav-icon">🔎</span>
              Lost & Found
            </button>

            <button
              className="nav-link-btn campus-service-link"
              onClick={() => handleNav('/wellness')}
            >
              <span className="nav-icon">🧘</span>
              Wellness Journal
            </button>
          </div>


          {/* ABOUT & COMMUNITY (About Us, Help, Our Social Media) */}
          <div className="nav-group">
            <span className="nav-group-title">ABOUT & COMMUNITY</span>

            <button
              className="nav-link-btn"
              onClick={() => {
                onClose()
                if (onOpenAbout) onOpenAbout()
              }}
            >
              <span className="nav-icon">🐝</span>
              About Us
            </button>

            <button
              className="nav-link-btn"
              onClick={() => {
                onClose()
                if (onOpenHelp) onOpenHelp()
              }}
            >
              <span className="nav-icon">❓</span>
              Help & Support
            </button>

            <button
              className="nav-link-btn"
              onClick={() => {
                onClose()
                if (onOpenSocial) onOpenSocial()
              }}
            >
              <span className="nav-icon">🌐</span>
              Our Social Media
            </button>
          </div>


          {/* ADMINISTRATION & CONTROL */}
          {isClubAdmin && (
          <div className="nav-group">
            <span className="nav-group-title">ADMINISTRATION & CONTROL</span>

            {isSuperAdmin && (
            <button
              className="nav-action-card"
              style={{ marginBottom: '10px', background: '#fef3c7' }}
              onClick={() => handleNav('/super-admin')}
            >
              <h4 style={{ color: '#92400e' }}>👑 Super Admin Portal</h4>
              <p>Manage all club admins, publish global media, manage events & application settings</p>
            </button>
            )}

            {isClubAdmin && (
            <button
              className="nav-action-card"
              onClick={() => handleNav('/club-admin')}
            >
              <h4>🛡️ Club Admin Portal</h4>
              <p>Manage your club, host fests, post announcements & attendance</p>
            </button>
            )}
          </div>
          )}

        </nav>


        {/* FOOTER */}
        <div className="drawer-footer">
          <p>© 2026 HiveX • Campus Events</p>
        </div>

      </aside>
    </div>
  )
}

export default SideDrawer