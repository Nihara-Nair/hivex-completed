import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { notificationsApi } from '../services/api'
import { isUserLoggedIn, getLoggedInStudent, onAuthStateChange } from '../utils/auth'
import './NotificationsModal.css'

const getDefaultGuestNotifications = () => {
  try {
    const savedNotifications = JSON.parse(
      localStorage.getItem('hivex-notifications') || '[]'
    )
    const notificationsCleared =
      localStorage.getItem('hivex-notifications-cleared') === 'true'

    const defaultNotifications = [
      {
        id: 'default-1',
        title: 'Hackathon Registration Open!',
        club: 'Coding Club',
        time: '10m ago',
        unread: true,
        type: 'club-announcement',
        desc: 'Team registrations for CodeSprint 2026 are now live on HiveX.'
      },
      {
        id: 'default-2',
        title: 'Audition Venue Updated',
        club: 'Cultural Club',
        time: '1h ago',
        unread: true,
        type: 'event-reminder',
        desc: 'Dance auditions shifted to Main Stage OAT.'
      },
      {
        id: 'default-3',
        title: 'Match Schedule Released',
        club: 'Sports Club',
        time: '3h ago',
        unread: false,
        type: 'club-announcement',
        desc: 'Check football group A fixtures inside the club page.'
      },
      {
        id: 'default-4',
        title: 'Volunteer Call Out',
        club: 'Robotics Club',
        time: '1d ago',
        unread: false,
        type: 'club-announcement',
        desc: 'Need 10 student volunteers for TechFest logistics.'
      }
    ]

    if (savedNotifications.length > 0) {
      return savedNotifications
    }
    if (notificationsCleared) {
      return []
    }
    return defaultNotifications
  } catch {
    return []
  }
}

function NotificationsModal({ isOpen, onClose }) {
  const navigate = useNavigate()
  const [loggedUser, setLoggedUser] = useState(getLoggedInStudent)
  const [notifications, setNotifications] = useState(() =>
    isUserLoggedIn() ? [] : getDefaultGuestNotifications()
  )

  useEffect(() => {
    const unsub = onAuthStateChange((isAuth, user) => {
      setLoggedUser(user)
      if (!isAuth) {
        setNotifications(getDefaultGuestNotifications())
      } else {
        setNotifications([])
      }
    })
    return unsub
  }, [])

  useEffect(() => {
    if (!isOpen || !isUserLoggedIn()) return

    let isMounted = true
    const fetchBackendNotifications = async () => {
      try {
        const list = await notificationsApi.getMy()
        if (!isMounted || !Array.isArray(list)) return

        const mapped = list.map((n) => ({
          id: n._id,
          backendId: n._id,
          title: n.title,
          club: n.clubId?.name || 'HiveX',
          clubUsername: n.clubId?.username || '',
          time: n.createdAt
            ? new Date(n.createdAt).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })
            : 'Recently',
          unread: !n.isRead,
          type: n.queryId?.reply ? 'club-reply' : n.type || 'club-announcement',
          desc: n.description || '',
          question: n.queryId?.question || '',
          reply: n.queryId?.reply || '',
          joinRequestId: n.joinRequestId?._id || n.joinRequestId || null,
          joinRequestStatus: n.joinRequestId?.status || null
        }))

        setNotifications((prev) => {
          const localOnly = prev.filter(
            (item) => !item.backendId && !String(item.id || '').startsWith('default-')
          )
          return [...mapped, ...localOnly]
        })
      } catch (err) {
        console.warn('Could not load backend notifications:', err)
      }
    }

    fetchBackendNotifications()
    window.addEventListener('focus', fetchBackendNotifications)
    return () => {
      isMounted = false
      window.removeEventListener('focus', fetchBackendNotifications)
    }
  }, [isOpen])

  if (!isOpen) return null

  const unreadCount = notifications.filter(
    (notification) => notification.unread
  ).length

  const saveNotifications = (updatedNotifications) => {
    setNotifications(updatedNotifications)

    const localOnly = updatedNotifications.filter((n) => !n.backendId)
    localStorage.setItem(
      'hivex-notifications',
      JSON.stringify(localOnly)
    )

    if (updatedNotifications.length > 0) {
      localStorage.removeItem('hivex-notifications-cleared')
    }
    window.dispatchEvent(new Event('hivex-notifications-updated'))
  }

  const markAsRead = async (id) => {
    const target = notifications.find((n) => n.id === id)
    if (target?.backendId && target.unread && isUserLoggedIn()) {
      try {
        await notificationsApi.markAsRead(target.backendId)
      } catch (err) {
        console.warn('Could not mark backend notification as read:', err)
      }
    }

    const updatedNotifications = notifications.map(
      (notification) =>
        notification.id === id
          ? {
              ...notification,
              unread: false
            }
          : notification
    )

    saveNotifications(updatedNotifications)
  }

  const markAllAsRead = async () => {
    if (isUserLoggedIn()) {
      try {
        await notificationsApi.markAllAsRead()
      } catch (err) {
        console.warn('Could not mark all backend notifications read:', err)
      }
    }

    const updatedNotifications = notifications.map(
      (notification) => ({
        ...notification,
        unread: false
      })
    )

    saveNotifications(updatedNotifications)
  }

  const clearAllNotifications = async () => {
    if (isUserLoggedIn()) {
      try {
        await notificationsApi.markAllAsRead()
      } catch (err) {
        console.warn('Could not mark all backend notifications read on clear:', err)
      }
    }

    setNotifications([])

    localStorage.setItem(
      'hivex-notifications',
      JSON.stringify([])
    )

    localStorage.setItem(
      'hivex-notifications-cleared',
      'true'
    )
    window.dispatchEvent(new Event('hivex-notifications-updated'))
  }

  return (
    <div
      className="modal-backdrop fade-in"
      onClick={onClose}
    >
      <div
        className="modal-content notifications-modal pop-in"
        onClick={(e) => e.stopPropagation()}
      >

        {/* HEADER */}

        <div className="modal-header">

          <div className="modal-title">

            <span className="modal-badge">
              🔔 Live Updates
            </span>

            <h2>
              Notifications
              {unreadCount > 0 && (
                <span className="notification-header-count">
                  {unreadCount}
                </span>
              )}
            </h2>

          </div>

          <button
            className="modal-close-btn"
            onClick={onClose}
          >
            ✕
          </button>

        </div>


        {/* ACTION BAR */}

        {notifications.length > 0 && (
          <div className="notification-actions">

            <button
              className="notification-action-btn"
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
            >
              ✓ Mark all as read
            </button>

            <button
              className="notification-clear-btn"
              onClick={clearAllNotifications}
            >
              🗑️ Clear all
            </button>

          </div>
        )}


        {/* BODY */}

        <div className="modal-body">

          <div className="notifications-list">

            {notifications.length === 0 ? (

              <div className="empty-notifications">

                <div className="empty-notification-icon">
                  🔔
                </div>

                <h3>
                  No notifications
                </h3>

                <p>
                  You're all caught up! New club updates,
                  event reminders and registration updates
                  will appear here.
                </p>

              </div>

            ) : (

              notifications.map((n) => (

                <div
                  key={n.id}
                  className={`notification-item ${
                    n.unread ? 'unread' : ''
                  }`}
                  onClick={() => markAsRead(n.id)}
                >

                  {/* UNREAD INDICATOR */}

                  <div className="notification-unread-indicator">
                    {n.unread && <span />}
                  </div>


                  {/* CONTENT */}

                  <div className="notification-content">

                    <div className="notification-top">

                      <span className="notif-club">
                        {n.club || 'HiveX'}
                      </span>

                      <span className="notif-time">
                        {n.time || 'Recently'}
                      </span>

                    </div>

                    <h4>
                      {n.title}
                    </h4>

                    <p>
                      {n.desc}
                    </p>

                    {n.type === 'membership' && (
                      <div className="membership-notif-footer">
                        {n.title?.toLowerCase().includes('accepted') && (
                          <span className="membership-status-pill accepted">
                            ✓ Accepted
                          </span>
                        )}
                        {n.title?.toLowerCase().includes('rejected') && (
                          <span className="membership-status-pill rejected">
                            ✕ Rejected
                          </span>
                        )}
                        {(loggedUser?.role === 'club-admin' ||
                          loggedUser?.role === 'super-admin') &&
                          n.title?.toLowerCase().includes('new join request') && (
                            <button
                              type="button"
                              className="membership-review-btn"
                              onClick={(e) => {
                                e.stopPropagation()
                                markAsRead(n.id)
                                onClose()
                                navigate(
                                  n.clubUsername
                                    ? `/club-admin/${n.clubUsername}?tab=members`
                                    : '/club-admin?tab=members'
                                )
                              }}
                            >
                              Review Join Request →
                            </button>
                          )}
                      </div>
                    )}


                    {/* CLUB REPLY */}

                    {n.type === 'club-reply' && (

                      <div className="club-conversation">

                        <div className="student-question">

                          <strong>
                            ❓ Your Question:
                          </strong>

                          <p>
                            {n.question}
                          </p>

                        </div>

                        {n.reply && (

                          <div className="notification-reply">

                            <strong>
                              💬 Club Reply:
                            </strong>

                            <p>
                              {n.reply}
                            </p>

                          </div>

                        )}

                      </div>

                    )}

                  </div>

                </div>

              ))

            )}

          </div>

        </div>

      </div>
    </div>
  )
}

export default NotificationsModal