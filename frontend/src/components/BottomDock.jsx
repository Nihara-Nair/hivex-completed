import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { notificationsApi } from '../services/api'
import { isUserLoggedIn, onAuthStateChange } from '../utils/auth'
import './BottomDock.css'

function BottomDock({ onOpenNotifications, onOpenCalendar }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [hasUnread, setHasUnread] = useState(true)

  const isHomeActive = location.pathname === '/'
  const isClubsActive = location.pathname.startsWith('/clubs')

  useEffect(() => {
    const checkUnread = async () => {
      if (!isUserLoggedIn()) {
        try {
          const saved = JSON.parse(localStorage.getItem('hivex-notifications') || '[]')
          const cleared = localStorage.getItem('hivex-notifications-cleared') === 'true'
          if (saved.length > 0) {
            setHasUnread(saved.some((n) => n.unread))
          } else {
            setHasUnread(!cleared)
          }
        } catch {
          setHasUnread(false)
        }
        return
      }

      try {
        const res = await notificationsApi.getUnreadCount()
        setHasUnread((res?.unreadCount || 0) > 0)
      } catch {
        // Fallback silently
      }
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkUnread()
      }
    }

    checkUnread()
    const unsubscribeAuth = onAuthStateChange(checkUnread)
    window.addEventListener('focus', checkUnread)
    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('hivex-notifications-updated', checkUnread)

    return () => {
      unsubscribeAuth()
      window.removeEventListener('focus', checkUnread)
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('hivex-notifications-updated', checkUnread)
    }
  }, [location.pathname])

  return (
    <nav className="bottom-dock-wrapper" aria-label="Bottom Navigation">
      <div className="bottom-dock-container">
        {/* 1. Home Button */}
        <button 
          className={`dock-item ${isHomeActive ? 'active' : ''}`}
          onClick={() => navigate('/')}
          title="Home Feed"
        >
          <div className="dock-icon-wrapper">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
          </div>
          <span className="dock-label">Home</span>
        </button>

        {/* 2. Notification Button */}
        <button 
          className="dock-item"
          onClick={onOpenNotifications}
          title="Notifications & Updates"
        >
          <div className="dock-icon-wrapper">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
            {hasUnread && <span className="notification-badge-dot"></span>}
          </div>
          <span className="dock-label">notification</span>
        </button>

        {/* 3. Join Club (+ Center Action Button -> Navigates to /clubs page as per sketch) */}
        <button 
          className={`dock-item join-club-highlight ${isClubsActive ? 'active-page' : ''}`}
          onClick={() => navigate('/clubs')}
          title="Join & Explore Clubs"
        >
          <div className="dock-icon-wrapper add-circle">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="16"></line>
              <line x1="8" y1="12" x2="16" y2="12"></line>
            </svg>
          </div>
          <span className="dock-label special">join club</span>
        </button>

        {/* 4. Calendar Button */}
        <button 
          className="dock-item"
          onClick={onOpenCalendar}
          title="Campus Calendar & Events"
        >
          <div className="dock-icon-wrapper">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
              <line x1="8" y1="14" x2="8.01" y2="14"></line>
              <line x1="12" y1="14" x2="12.01" y2="14"></line>
              <line x1="16" y1="14" x2="16.01" y2="14"></line>
              <line x1="8" y1="18" x2="8.01" y2="18"></line>
              <line x1="12" y1="18" x2="12.01" y2="18"></line>
            </svg>
          </div>
          <span className="dock-label">calendar</span>
        </button>
      </div>
    </nav>
  )
}

export default BottomDock
