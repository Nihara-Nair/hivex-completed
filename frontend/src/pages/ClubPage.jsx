import { useParams, Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { clubs } from '../data/clubs'
import { clubsApi, postsApi, eventsApi } from '../services/api'
import PostCard from '../components/PostCard'
import AskClubModal from '../components/AskClubModal'
import LoginRequiredModal from '../components/LoginRequiredModal'
import { isUserLoggedIn, getLoggedInStudent } from '../utils/auth'
import './ClubPage.css'

function ClubPage({ onRegister }) {
  const { clubId } = useParams()

  const seedClub = clubs.find((item) => item.id === clubId || item.username === `@${clubId}`)

  const [backendClub, setBackendClub] = useState(null)
  const [backendLoaded, setBackendLoaded] = useState(false)
  const [isAskClubOpen, setIsAskClubOpen] = useState(false)
  const [authModal, setAuthModal] = useState({
    isOpen: false,
    actionName: ''
  })

  const [joined, setJoined] = useState(false)
  const [joinStatus, setJoinStatus] = useState('none') // 'none' | 'pending' | 'accepted' | 'rejected'
  const [joinLoading, setJoinLoading] = useState(false)

  /* LOAD POSTS CREATED BY CLUB ADMIN FOR THIS SPECIFIC CLUB */
  const [adminPosts, setAdminPosts] = useState(() => {
    const savedPosts = localStorage.getItem(`hivex-club-posts-${clubId}`)
    if (!savedPosts) return []
    try {
      return JSON.parse(savedPosts)
    } catch {
      return []
    }
  })

  const [backendEvents, setBackendEvents] = useState([])

  const [galleryImages, setGalleryImages] = useState(() => {
    const savedImages = localStorage.getItem(`hivex-club-gallery-${clubId}`)
    return savedImages ? JSON.parse(savedImages) : []
  })

  // Only the super admin, or the admin assigned to THIS club, may manage it
  const loggedStudent = getLoggedInStudent()
  const currentUserId = loggedStudent?._id || loggedStudent?.id
  const canManageClub =
    isUserLoggedIn() &&
    (loggedStudent?.role === 'super-admin' ||
      (loggedStudent?.role === 'club-admin' &&
        !!backendClub &&
        (backendClub.adminId?._id === currentUserId ||
          backendClub.adminId === currentUserId)))

  // Load backend club record, membership, join request status, club posts & events
  useEffect(() => {
    const loadBackendClubData = async () => {
      try {
        const allClubs = await clubsApi.getAll()
        if (Array.isArray(allClubs)) {
          setBackendLoaded(true)
          const match = allClubs.find(
            (c) =>
              c.username === clubId ||
              c._id === clubId ||
              (seedClub && c.name?.toLowerCase() === seedClub.name?.toLowerCase())
          )

          if (match) {
            setBackendClub(match)

            // Check if user is a member or has a pending/rejected join request via backend
            if (isUserLoggedIn()) {
              const [myClubs, myRequests] = await Promise.all([
                clubsApi.getMyClubs().catch(() => []),
                clubsApi.getMyJoinRequests().catch(() => [])
              ])
              const isMem = Array.isArray(myClubs) && myClubs.some((c) => c._id === match._id)
              if (isMem) {
                setJoined(true)
                setJoinStatus('accepted')
              } else {
                setJoined(false)
                const matchingReq = Array.isArray(myRequests)
                  ? myRequests.find((r) => (r.clubId?._id || r.clubId) === match._id)
                  : null
                setJoinStatus(matchingReq?.status || 'none')
              }
            } else {
              setJoined(false)
              setJoinStatus('none')
            }

            // Fetch club posts from backend
            const clubPosts = await postsApi.getByClub(match._id).catch(() => [])
            if (Array.isArray(clubPosts)) {
              const mappedPosts = clubPosts.map((p) => ({
                id: p._id,
                postId: p._id,
                title: p.title || '',
                content: p.content || '',
                type: p.type || 'general',
                likes: Array.isArray(p.likes) ? p.likes.length : 0,
                comments: p.commentsCount ?? 0,
                registrationsCount: p.registrationsCount ?? 0,
                registrationType: p.registrationType || (p.type === 'volunteer' ? 'volunteer' : ''),
                actionText:
                  p.actionText ||
                  (p.type === 'volunteer' ? 'Register as Volunteer' : ''),
                actionUrl: p.actionUrl || '#',
                eventDate: p.eventDate || '',
                eventTime: p.eventTime || '',
                eventLocation: p.eventLocation || '',
                imageUrl: p.image || '',
                imageSrc: p.image || '',
                videoUrl: p.video || '',
                isClosed: Boolean(p.isClosed)
              }))
              setAdminPosts(mappedPosts)
            }

            // Fetch club events from backend
            const events = await eventsApi.getByClub(match._id).catch(() => [])
            if (Array.isArray(events)) {
              const mappedEvents = events.map((e) => ({
                id: e._id,
                eventId: e._id,
                title: e.title,
                content: e.description,
                type: 'event',
                likes: 0,
                comments: 0,
                actionText: e.registrationRequired ? 'Register Now' : '',
                actionUrl: '#',
                eventDate: e.date || '',
                eventTime: e.time || '',
                eventLocation: e.location || '',
                imageUrl: e.image || '',
                imageSrc: e.image || '',
                isClosed: false,
                registrationRequired: e.registrationRequired
              }))
              setBackendEvents(mappedEvents)
            }
          } else {
            setBackendClub(null)
          }
        }
      } catch (err) {
        console.error('Failed to load club backend data:', err)
      }
    }

    loadBackendClubData()

    const loadLocal = () => {
      const savedImages = localStorage.getItem(`hivex-club-gallery-${clubId}`)
      setGalleryImages(savedImages ? JSON.parse(savedImages) : [])
    }
    loadLocal()

    window.addEventListener('storage', loadLocal)
    window.addEventListener('focus', loadBackendClubData)
    window.addEventListener('hivex-auth-change', loadBackendClubData)
    window.addEventListener('hivex-clubs-updated', loadBackendClubData)
    window.addEventListener('hivex-join-requests-updated', loadBackendClubData)
    window.addEventListener('hivex-events-updated', loadBackendClubData)
    window.addEventListener('hivex-post-created', loadBackendClubData)
    return () => {
      window.removeEventListener('storage', loadLocal)
      window.removeEventListener('focus', loadBackendClubData)
      window.removeEventListener('hivex-auth-change', loadBackendClubData)
      window.removeEventListener('hivex-clubs-updated', loadBackendClubData)
      window.removeEventListener('hivex-join-requests-updated', loadBackendClubData)
      window.removeEventListener('hivex-events-updated', loadBackendClubData)
      window.removeEventListener('hivex-post-created', loadBackendClubData)
    }
  }, [clubId])

  const club = backendClub
    ? {
        id: backendClub.username || backendClub._id,
        name: backendClub.name,
        username: `@${backendClub.username || backendClub._id}`,
        icon: backendClub.icon || seedClub?.icon || '🎪',
        category: backendClub.category || seedClub?.category || 'general',
        description: backendClub.description || seedClub?.description || '',
        memberCount: backendClub.memberCount ?? backendClub.members?.length ?? 0,
        posts: seedClub?.posts || []
      }
    : backendLoaded
    ? null
    : seedClub

  if (!club) {
    return (
      <main className="club-page">
        <h2>Club not found</h2>
        <Link to="/clubs">Back to Clubs</Link>
      </main>
    )
  }

  /* JOIN REQUEST / LEAVE CLUB WITH AUTH CHECK & ADMIN APPROVAL */
  const handleJoinClub = async () => {
    if (!isUserLoggedIn()) {
      setAuthModal({
        isOpen: true,
        actionName: `join the ${club.name} community`
      })
      return
    }

    if (!backendClub?._id) {
      alert("This club isn't connected to the server yet. Please try again later.")
      return
    }

    if (joinLoading) return

    if (joinStatus === 'pending') {
      alert(`⏳ Your request to join ${club.name} is already pending approval from the club admin.`)
      return
    }

    try {
      setJoinLoading(true)
      if (joined) {
        await clubsApi.leave(backendClub._id)
        setJoined(false)
        setJoinStatus('none')
        setBackendClub((prev) =>
          prev
            ? {
                ...prev,
                memberCount: Math.max(0, (prev.memberCount ?? prev.members?.length ?? 1) - 1)
              }
            : prev
        )
        window.dispatchEvent(new Event('hivex-clubs-updated'))
        window.dispatchEvent(new Event('hivex-join-requests-updated'))
        alert(`You have left ${club.name}.`)
      } else {
        await clubsApi.join(backendClub._id)
        setJoined(false)
        setJoinStatus('pending')
        window.dispatchEvent(new Event('hivex-join-requests-updated'))
        window.dispatchEvent(new Event('hivex-notifications-updated'))
        alert(`📩 Your request to join ${club.name} has been sent to the club admin for approval!`)
      }
    } catch (err) {
      console.error('Club membership action failed:', err)
      alert(err?.message || 'Failed to process your club join request.')
    } finally {
      setJoinLoading(false)
    }
  }

  const handleOpenAskClub = () => {
    if (!isUserLoggedIn()) {
      setAuthModal({
        isOpen: true,
        actionName: `send an inquiry or message to ${club.name}`
      })
      return
    }
    setIsAskClubOpen(true)
  }

  /* COMBINE ADMIN POSTS, BACKEND EVENTS, AND SEED POSTS FOR THIS SPECIFIC CLUB ONLY */
  const allPosts = [...backendEvents, ...adminPosts, ...club.posts]

  const eventPosts = allPosts.filter((post) => post.type === 'event' || post.type === 'registration')
  const normalPosts = allPosts.filter((post) => post.type !== 'event' && post.type !== 'registration')

  // Helper for club registration type
  const getClubRegType = (post) => {
    if (post.registrationType) return post.registrationType
    if (club.category === 'sport' || club.id === 'volleyball' || club.id === 'basketball') {
      return 'team'
    }
    if (post.type === 'volunteer') return 'volunteer'
    return 'single'
  }

  return (
    <main className="club-page fade-in">
      {/* AUTH GATE MODAL */}
      <LoginRequiredModal
        isOpen={authModal.isOpen}
        onClose={() => setAuthModal({ isOpen: false, actionName: '' })}
        actionName={authModal.actionName}
      />

      {/* CLUB HEADER */}
      <section className="club-header">
        <div className="club-profile-icon">{club.icon}</div>

        <div className="club-details">
          <h2>{club.name}</h2>
          <p className="club-username">
            {club.username}
            {typeof club.memberCount === 'number' && (
              <span className="club-member-pill">
                {' '}
                • 👥 {club.memberCount} {club.memberCount === 1 ? 'Member' : 'Members'}
              </span>
            )}
          </p>
          <p>{club.description}</p>

          <div className="club-action-buttons">
            <button
              className={`join-button ${
                joined ? 'joined' : joinStatus === 'pending' ? 'pending' : ''
              }`}
              onClick={handleJoinClub}
              disabled={joinLoading}
            >
              {joinLoading
                ? 'Sending...'
                : joined
                ? '✓ Joined'
                : joinStatus === 'pending'
                ? '⏳ Request Pending'
                : joinStatus === 'rejected'
                ? 'Request Again'
                : 'Join Club'}
            </button>

            <button className="ask-club-button" onClick={handleOpenAskClub}>
              💬 Ask Club
            </button>

            {canManageClub && (
              <Link
                to={`/club-admin/${clubId}`}
                className="ask-club-button"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  textDecoration: 'none',
                  fontWeight: '700'
                }}
              >
                ⚙️ Manage Club
              </Link>
            )}
          </div>

          {joinStatus === 'pending' && !joined && (
            <p className="join-status-note pending">
              ⏳ Your request to join {club.name} is pending approval from the club admin.
            </p>
          )}
          {joinStatus === 'rejected' && !joined && (
            <p className="join-status-note rejected">
              ❌ Your previous request to join {club.name} was rejected by the club admin.
            </p>
          )}
        </div>
      </section>

      {/* EVENTS & REGISTRATIONS */}
      <section className="club-feed club-events-section">
        <div className="club-section-heading">
          <div>
            <p className="club-section-label">UPCOMING</p>
            <h2>📅 Events & Competitions</h2>
          </div>
          <span className="club-event-count">
            {eventPosts.length} {eventPosts.length === 1 ? 'Event' : 'Events'}
          </span>
        </div>

        {eventPosts.length === 0 ? (
          <div className="club-empty-state">
            <h3>No upcoming events</h3>
            <p>New club events and competitions will appear here.</p>
          </div>
        ) : (
          eventPosts.map((post) => {
            const regType = getClubRegType(post)
            const actionText = post.actionText || (regType === 'team' ? 'Register Team Now' : regType === 'ticket' ? 'Buy Ticket' : 'Register Now')

            return (
              <PostCard
                key={`event-${post.id}`}
                id={post.id}
                author={club.name}
                clubIcon={club.icon}
                username={club.username}
                time="Recently"
                title={post.title}
                content={post.content}
                likes={post.likes || 0}
                comments={post.comments || 0}
                registrationsCount={post.registrationsCount || 0}
                type={post.type || 'event'}
                actionText={actionText}
                actionUrl="#"
                eventDate={post.eventDate}
                eventTime={post.eventTime}
                eventLocation={post.eventLocation}
                imageSrc={post.imageUrl || post.imageSrc || post.image}
                videoSrc={post.videoUrl || post.videoSrc || post.video}
                isRegistrationClosed={post.isClosed}
                canManage={canManageClub && Boolean(post.postId)}
                registrationType={regType}
                onRegister={() => {
                  if (onRegister) {
                    onRegister({
                      clubName: club.name,
                      eventName: post.title || post.content.split('\n')[0] || `${club.name} Event`,
                      registrationType: regType,
                      isClosed: post.isClosed,
                      postId: post.postId || null,
                      eventId: post.eventId || null
                    })
                  }
                }}
              />
            )
          })
        )}
      </section>

      {/* ANNOUNCEMENTS & UPDATES */}
      <section className="club-feed">
        <h2>📢 Announcements & Updates</h2>

        {normalPosts.length === 0 ? (
          <div className="club-empty-state">
            <h3>No announcements yet</h3>
            <p>Club announcements and updates will appear here.</p>
          </div>
        ) : (
          normalPosts.map((post) => (
            <PostCard
              key={post.id}
              id={post.id}
              author={club.name}
              clubIcon={club.icon}
              username={club.username}
              time="Recently"
              title={post.title}
              content={post.content}
              likes={post.likes || 0}
              comments={post.comments || 0}
              registrationsCount={post.registrationsCount || 0}
              type={post.type || 'announcement'}
              actionText={post.actionText}
              actionUrl="#"
              eventDate={post.eventDate}
              eventTime={post.eventTime}
              eventLocation={post.eventLocation}
              imageSrc={post.imageUrl || post.imageSrc || post.image}
              videoSrc={post.videoUrl || post.videoSrc || post.video}
              isRegistrationClosed={post.isClosed}
              canManage={canManageClub && Boolean(post.postId)}
              registrationType={getClubRegType(post)}
              onRegister={() => {
                if (onRegister) {
                  onRegister({
                    clubName: club.name,
                    eventName: post.title || post.content.split('\n')[0] || `${club.name} Post`,
                    registrationType: getClubRegType(post),
                    isClosed: post.isClosed,
                    postId: post.postId || null,
                    eventId: post.eventId || null
                  })
                }
              }}
            />
          ))
        )}
      </section>

      {/* GALLERY */}
      {galleryImages.length > 0 && (
        <section className="club-feed club-gallery-section">
          <div className="club-section-heading">
            <div>
              <p className="club-section-label">MEMORIES</p>
              <h2>📸 Gallery</h2>
            </div>
            <span className="club-event-count">
              {galleryImages.length} {galleryImages.length === 1 ? 'Image' : 'Images'}
            </span>
          </div>

          <div className="student-gallery-grid">
            {galleryImages.map((img) => (
              <div key={img.id} className="student-gallery-item">
                <img src={img.url} alt={`${club.name} gallery item`} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ASK CLUB MODAL */}
      <AskClubModal
        isOpen={isAskClubOpen}
        onClose={() => setIsAskClubOpen(false)}
        clubName={club.name}
        clubId={backendClub?._id}
      />
    </main>
  )
}

export default ClubPage