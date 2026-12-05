import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { clubs } from '../data/clubs'
import { authApi, clubsApi, eventsApi, postsApi, registrationsApi } from '../services/api'
import { getLoggedInStudent, isUserLoggedIn, onAuthStateChange, setLoggedInStudent } from '../utils/auth'
import PostCard from '../components/PostCard'
import HomePostComposer from '../components/HomePostComposer'
import LiveScoreWidget from '../components/LiveScoreWidget'
import './Home.css'

const mapBackendPost = (p, currentUserId) => {
  const club = p.clubId || null
  const authorName = club?.name || p.authorId?.name || 'HiveX Administration'
  const username = club?.username ? `@${club.username}` : '@superadmin'
  const authorSublabel = club?.name
    ? p.authorId?.name
      ? `Posted by ${p.authorId.name}`
      : ''
    : 'Super Admin Broadcast'
  const likesArr = Array.isArray(p.likes) ? p.likes : []
  const isLiked = currentUserId
    ? likesArr.some((uid) => (uid?._id || uid).toString() === currentUserId.toString())
    : false

  let regType = p.registrationType || ''
  let btnText = p.actionText || ''

  if (!btnText && regType !== 'none') {
    if (p.type === 'event' || p.type === 'registration') {
      if (regType === 'team' || club?.category === 'sport') {
        regType = regType || 'team'
        btnText = regType === 'team' ? 'Register Team Now' : 'Register Now'
      } else if (regType === 'ticket') {
        btnText = 'Buy Ticket'
      } else if (regType === 'single' || !regType) {
        regType = 'single'
        btnText = 'Register Now'
      }
    } else if (p.type === 'volunteer' || regType === 'volunteer') {
      regType = 'volunteer'
      btnText = 'Register as Volunteer'
    }
  }

  return {
    id: p._id,
    postId: p._id,
    clubId: club?._id || null,
    author: authorName,
    authorSublabel,
    clubIcon: club?.icon || (!club ? '👑' : ''),
    username,
    time: p.createdAt
      ? new Date(p.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      : 'Recently',
    title: p.title || '',
    content: p.content || '',
    likes: likesArr.length,
    isLiked,
    comments: p.commentsCount ?? 0,
    registrationsCount: p.registrationsCount ?? 0,
    type: p.type || 'general',
    actionText: btnText,
    actionUrl: p.actionUrl || '#',
    registrationType: regType || 'single',
    clubCategory: club?.category || p.category || 'general',
    imageUrl: p.image || '',
    imageSrc: p.image || '',
    videoUrl: p.video || '',
    eventDate: p.eventDate || '',
    eventTime: p.eventTime || '',
    eventLocation: p.eventLocation || '',
    isClosed: Boolean(p.isClosed)
  }
}

function Home({ onRegister }) {
  const navigate = useNavigate()

  const [activeCategory, setActiveCategory] = useState('all')
  const [isLoggedIn, setIsLoggedIn] = useState(isUserLoggedIn)
  const [currentUser, setCurrentUser] = useState(getLoggedInStudent)
  const [backendClubs, setBackendClubs] = useState([])
  const [clubsLoaded, setClubsLoaded] = useState(false)
  const [myRegistrations, setMyRegistrations] = useState([])

  const categories = [
    {
      id: 'all',
      label: '🔥 All Feed',
      colorClass: 'all'
    },
    {
      id: 'tech',
      label: '💻 Tech & Code',
      colorClass: 'tech'
    },
    {
      id: 'sport',
      label: '⚽ Sports & Games',
      colorClass: 'sport'
    },
    {
      id: 'culture',
      label: '🎭 Drama & Fests',
      colorClass: 'culture'
    },
    {
      id: 'social',
      label: '👥 Social & Service',
      colorClass: 'social'
    },
    {
      id: 'clubs',
      label: '📚 Clubs Directory',
      colorClass: 'clubs',
      route: '/clubs'
    },
    {
      id: 'lost-found',
      label: '🔎 Lost & Found',
      colorClass: 'lost-found',
      route: '/lost-found'
    },
    {
      id: 'wellness',
      label: '🧘 Wellness Journal',
      colorClass: 'wellness',
      route: '/wellness'
    }
  ]

  const [posts, setPosts] = useState(() => {
    const collected = []
    clubs.forEach((club) => {
      try {
        const saved = JSON.parse(localStorage.getItem(`hivex-club-posts-${club.id}`) || '[]')
        saved.forEach((p) => {
          // Determine registration type and actionText based on post and club category
          let regType = p.registrationType || 'single'
          let btnText = p.actionText || ''

          if (!btnText) {
            if (p.type === 'event' || p.type === 'registration') {
              if (club.category === 'sport') {
                regType = 'team'
                btnText = 'Register Team Now'
              } else if (p.type === 'fest' || club.id === 'spandan' || p.title?.toLowerCase().includes('fest')) {
                regType = 'ticket'
                btnText = 'Buy Ticket'
              } else {
                regType = 'single'
                btnText = 'Register Now'
              }
            } else if (p.type === 'volunteer') {
              regType = 'volunteer'
              btnText = 'Register as Volunteer'
            }
          }

          collected.push({
            id: `post-${club.id}-${p.id}`,
            author: club.name,
            username: club.username || `@${club.id}`,
            time: p.date || 'Recently',
            content: p.title ? `${p.title}\n${p.content}` : p.content,
            likes: p.likes || 18,
            comments: p.comments || 4,
            type: p.type || 'announcement',
            actionText: btnText,
            actionUrl: p.actionUrl || '#',
            registrationType: regType,
            clubCategory: club.category || 'tech',
            imageUrl: p.imageUrl || p.imageSrc || '',
            videoUrl: p.videoUrl || p.videoSrc || '',
            eventDate: p.eventDate || '',
            eventTime: p.eventTime || '',
            eventLocation: p.eventLocation || '',
            isClosed: p.isClosed || false
          })
        })
          } catch {
            // ignore malformed cached club posts
          }
    })

    // Corrected, rich default posts with proper registration options according to club category
    const defaultPosts = [
      {
        id: 'feed-1',
        author: 'Fergusson Football Club',
        username: '@footballclub',
        time: '2 hours ago',
        content:
          '⚽ Inter-College Football Cup 2026 is officially kicking off next Friday! 11-a-side group tournament. Register your college/department team now with complete player roster details.',
        likes: 156,
        comments: 32,
        type: 'event',
        actionText: 'Register Team Now',
        registrationType: 'team',
        actionUrl: '#',
        clubCategory: 'sport',
        imageUrl: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800&auto=format&fit=crop&q=60',
        eventDate: 'OCT 16',
        eventTime: '04:00 PM',
        eventLocation: 'Main Gymkhana Sports Ground'
      },
      {
        id: 'feed-2',
        author: 'Volleyball Club',
        username: '@volleyballclub',
        time: '3 hours ago',
        content:
          '🏐 Annual Intra-College Volleyball Championship Trophy! 6-a-side team competition. Limited to 16 teams. Gather your class squad and submit your team roster!',
        likes: 98,
        comments: 14,
        type: 'event',
        actionText: 'Register Team Now',
        registrationType: 'team',
        actionUrl: '#',
        clubCategory: 'sport',
        imageUrl: 'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?w=800&auto=format&fit=crop&q=60',
        eventDate: 'OCT 18',
        eventTime: '03:30 PM',
        eventLocation: 'Fergusson Gymkhana Volleyball Court'
      },
      {
        id: 'feed-3',
        author: 'Spandan Fest Committee',
        username: '@spandanfest',
        time: '4 hours ago',
        content:
          '🎉 SPANDAN 2026 Mega Campus Passes Are Live! Includes access to 3 epic days of cultural concerts, celebrity performances, DJ nights & gaming arenas. Meet admin at SAC Room 102 for pass collection.',
        likes: 312,
        comments: 54,
        type: 'event',
        actionText: 'Buy Ticket',
        registrationType: 'ticket',
        actionUrl: '#',
        clubCategory: 'culture',
        imageUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=60',
        eventDate: 'OCT 24-26',
        eventTime: '10:00 AM Onwards',
        eventLocation: 'Main Amphitheatre & Ground'
      },
      {
        id: 'feed-4',
        author: 'Coding Club',
        username: '@codingclub',
        time: '5 hours ago',
        content:
          '⚡ CodeSprint 2026: 24-Hour AI & Web Dev Hackathon! Build AI agents, fullstack platforms, or open-source tools. Cash prize pool of ₹50,000 + internship referrals. Teams of 2-4.',
        likes: 184,
        comments: 38,
        type: 'registration',
        actionText: 'Register Team Now',
        registrationType: 'team',
        actionUrl: '#',
        clubCategory: 'tech',
        imageUrl: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop&q=60',
        eventDate: 'OCT 20',
        eventTime: '09:00 AM',
        eventLocation: 'Computer Science Department Lab 3'
      },
      {
        id: 'feed-5',
        author: 'Basketball Club',
        username: '@basketballclub',
        time: '1 day ago',
        content:
          '🏀 Single Player Selection Trials for Fergusson College Men & Women Basketball Teams. Individual assessment on shooting, agility, and scrimmage play. Bring your student ID.',
        likes: 122,
        comments: 18,
        type: 'event',
        actionText: 'Register Now',
        registrationType: 'single',
        actionUrl: '#',
        clubCategory: 'sport',
        imageUrl: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800&auto=format&fit=crop&q=60',
        eventDate: 'OCT 14',
        eventTime: '04:00 PM',
        eventLocation: 'College Basketball Court'
      },
      {
        id: 'feed-6',
        author: 'Abhinay Cultural Society',
        username: '@culturalclub',
        time: '1 day ago',
        content:
          '🎭 Solo Stage Acting & Scriptwriting Auditions for the Annual College Play. Individual registrations open for all arts, science, and commerce students.',
        likes: 145,
        comments: 21,
        type: 'volunteer',
        actionText: 'Register Now',
        registrationType: 'single',
        actionUrl: '#',
        clubCategory: 'culture',
        imageUrl: 'https://images.unsplash.com/photo-1460723237483-7a6dc9d0b212?w=800&auto=format&fit=crop&q=60',
        eventDate: 'OCT 15',
        eventTime: '02:00 PM',
        eventLocation: 'Open Air Theatre (OAT)'
      },
      {
        id: 'feed-7',
        author: 'Sathi',
        username: '@sathi',
        time: '2 days ago',
        content:
          '🤝 Sathi is looking for dedicated student volunteers to assist visually impaired students during the upcoming semester examinations as scribes and study partners.',
        likes: 168,
        comments: 27,
        type: 'volunteer',
        actionText: 'Register as Volunteer',
        registrationType: 'volunteer',
        actionUrl: '#',
        clubCategory: 'social',
        eventDate: 'OCT 12',
        eventTime: '11:00 AM',
        eventLocation: 'Seminar Hall 1'
      },
      {
        id: 'feed-8',
        author: 'Harmony Music Club',
        username: '@musicsociety',
        time: '2 days ago',
        content:
          '🎵 Open Mic Jam Session this Wednesday at 6 PM inside SAC Courtyard. Bring your guitars, vocals, or synth controllers! Free entry for all students.',
        likes: 115,
        comments: 19,
        type: 'announcement',
        actionText: '',
        actionUrl: '#',
        clubCategory: 'music'
      }
    ]

    return [...collected, ...defaultPosts]
  })

  const [backendEvents, setBackendEvents] = useState(null)

  // Keep currentUser synced with login/logout and refresh role silently
  useEffect(() => {
    const unsub = onAuthStateChange((auth, user) => {
      setIsLoggedIn(auth)
      setCurrentUser(user)
      if (!auth) {
        setMyRegistrations([])
      }
    })

    if (isUserLoggedIn()) {
      authApi
        .getMe()
        .then((res) => {
          if (res?.user) {
            const freshUser = {
              ...getLoggedInStudent(),
              ...res.user,
              id: res.user._id || res.user.id
            }
            setCurrentUser(freshUser)
            setLoggedInStudent(freshUser)
          }
        })
        .catch(() => {})
    }

    return unsub
  }, [])

  const fetchBackendPosts = useCallback(async () => {
    try {
      const loggedInNow = isUserLoggedIn()
      const [backendPosts, fetchedClubs, fetchedEvents, fetchedMyRegs] = await Promise.all([
        postsApi.getAll().catch(() => null),
        clubsApi.getAll().catch(() => null),
        eventsApi.getAll().catch(() => null),
        loggedInNow ? registrationsApi.getMy().catch(() => []) : Promise.resolve([])
      ])

      if (Array.isArray(fetchedClubs)) {
        setBackendClubs(fetchedClubs)
        setClubsLoaded(true)
      }

      if (Array.isArray(fetchedMyRegs)) {
        setMyRegistrations(fetchedMyRegs)
      }

      if (Array.isArray(fetchedEvents)) {
        setBackendEvents(
          fetchedEvents.map((ev) => ({
            id: ev._id,
            date: ev.date || 'TBA',
            month: '',
            category: ev.clubId?.name?.toUpperCase() || 'EVENT',
            title: ev.title,
            time: ev.time || 'TBA',
            location: ev.location || 'Campus'
          }))
        )
      }

      if (Array.isArray(backendPosts)) {
        const student = getLoggedInStudent()
        const currentUserId = student?.id || student?._id
        const mapped = backendPosts.map((p) => mapBackendPost(p, currentUserId))

        // Hide hardcoded posts for seed clubs that were deleted from the database
        const deletedSeedClubs = Array.isArray(fetchedClubs)
          ? clubs.filter(
              (sc) =>
                !fetchedClubs.some(
                  (bc) =>
                    bc.username === sc.id ||
                    bc.name?.toLowerCase() === sc.name?.toLowerCase()
                )
            )
          : []

        setPosts((prev) => {
          const defaultOnly = prev
            .filter((p) => typeof p.id === 'string' && p.id.startsWith('feed-'))
            .filter(
              (p) =>
                !deletedSeedClubs.some(
                  (dc) =>
                    dc.name?.toLowerCase() === p.author?.toLowerCase() ||
                    p.username?.toLowerCase().includes(dc.id.toLowerCase())
                )
            )
          return [...mapped, ...defaultOnly]
        })
      }
    } catch (err) {
      console.error('Failed to fetch posts from backend:', err)
    }
  }, [])

  // Fetch backend posts, clubs, and events and sync with feed
  useEffect(() => {
    const handleRefresh = () => {
      fetchBackendPosts()
    }

    const timer = setTimeout(handleRefresh, 0)

    window.addEventListener('storage', handleRefresh)
    window.addEventListener('focus', handleRefresh)
    window.addEventListener('hivex-auth-change', handleRefresh)
    window.addEventListener('hivex-post-created', handleRefresh)
    window.addEventListener('hivex-clubs-updated', handleRefresh)
    window.addEventListener('hivex-events-updated', handleRefresh)
    window.addEventListener('hivex-registration-submitted', handleRefresh)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('storage', handleRefresh)
      window.removeEventListener('focus', handleRefresh)
      window.removeEventListener('hivex-auth-change', handleRefresh)
      window.removeEventListener('hivex-post-created', handleRefresh)
      window.removeEventListener('hivex-clubs-updated', handleRefresh)
      window.removeEventListener('hivex-events-updated', handleRefresh)
      window.removeEventListener('hivex-registration-submitted', handleRefresh)
    }
  }, [fetchBackendPosts])

  const currentUserId = currentUser?.id || currentUser?._id
  const assignedClub = backendClubs.find(
    (bc) =>
      currentUserId &&
      (bc.adminId?._id === currentUserId || bc.adminId === currentUserId)
  ) || null

  const handleComposerPostCreated = (createdPost) => {
    const mapped = mapBackendPost(createdPost, currentUserId)
    setPosts((prev) => [mapped, ...prev.filter((item) => item.id !== mapped.id)])
  }

  const handlePostUpdated = (postId, updates) => {
    setPosts((prev) =>
      prev.map((item) => (item.id === postId ? { ...item, ...updates } : item))
    )
  }

  const handlePostDeleted = (postId) => {
    setPosts((prev) => prev.filter((item) => item.id !== postId))
  }

  const filteredPosts =
    activeCategory === 'all'
      ? posts
      : posts.filter((p) => p.clubCategory === activeCategory)

  const importantEvents = [
    {
      id: 1,
      date: '14',
      month: 'OCT',
      category: 'SPORTS',
      title: 'Basketball Selection Trials',
      time: '04:00 PM',
      location: 'Gymkhana Court'
    },
    {
      id: 2,
      date: '16',
      month: 'OCT',
      category: 'SPORTS',
      title: 'Inter-College Football Cup',
      time: '04:00 PM',
      location: 'Main Sports Ground'
    },
    {
      id: 3,
      date: '20',
      month: 'OCT',
      category: 'TECH',
      title: 'CodeSprint 24h Hackathon',
      time: '09:00 AM',
      location: 'CS Lab 3'
    },
    {
      id: 4,
      date: '24',
      month: 'OCT',
      category: 'FEST',
      title: 'SPANDAN 2026 Annual Fest',
      time: '10:00 AM',
      location: 'Main Amphitheatre'
    },
    {
      id: 5,
      date: '28',
      month: 'OCT',
      category: 'SOCIAL',
      title: 'Sathi Volunteer Scribe Orientation',
      time: '11:00 AM',
      location: 'Seminar Hall 1'
    }
  ]

  return (
    <main className="home-layout fade-in">
      {/* LEFT SIDEBAR: LIVE SPORTS SCORE ON TOP + SCROLLABLE CATEGORIES */}
      <aside className="category-sidebar">
        {/* 🔴 LIVE SPORTS EVENT SCORE WIDGET ON TOP OF LEFT SIDEBAR */}
        <div className="live-score-top-fixed">
          <LiveScoreWidget />
        </div>

        {/* CATEGORY LIST SCROLLABLE SECTION */}
        <div className="sidebar-category-scroll-container">
          <div className="sidebar-category-list">
            {categories.map((cat) => (
              <button
                key={cat.id}
                className={`sidebar-category-btn ${cat.colorClass} ${
                  activeCategory === cat.id ? 'active' : ''
                }`}
                onClick={() => {
                  if (cat.route) {
                    navigate(cat.route)
                    return
                  }
                  setActiveCategory(cat.id)
                }}
              >
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* CENTER / MAIN FEED */}
      <section className="home-main-content">
        {/* Welcome Announcement Banner */}
        <section className="welcome-banner-card">
          <div className="banner-content">
            <span className="banner-tag">🌟 FERGUSSON CAMPUS HIGHLIGHT</span>
            <h2>SPANDAN 2026 Passes & Inter-College Sports Live!</h2>
            <p>
              Over 30+ club tournaments, fests, hackathons & sports competitions happening this month.
            </p>
          </div>

          <button className="banner-explore-btn" onClick={() => navigate('/fests/spandan')}>
            Explore Fest & Passes ➔
          </button>
        </section>

        {/* Admin Post Composer (Visible on Homepage only to Club Admins & Super Admin) */}
        {isLoggedIn && (currentUser?.role === 'club-admin' || currentUser?.role === 'super-admin') && (
          <HomePostComposer
            currentUser={currentUser}
            backendClubs={backendClubs}
            clubsLoaded={clubsLoaded}
            assignedClub={assignedClub}
            onPostCreated={handleComposerPostCreated}
          />
        )}

        {/* Main Feed Header */}
        <div className="feed-header-bar">
          <h3>Campus Activity Feed</h3>
          <span className="feed-count-badge">
            {filteredPosts.length} Active Posts
          </span>
        </div>

        {/* Campus Feed List */}
        <section className="feed-posts-list">
          {filteredPosts.length > 0 ? (
            filteredPosts.map((post) => {
              const matchedReg = post.postId
                ? myRegistrations.find((r) => (r.postId?._id || r.postId) === post.postId)
                : null
              const canManagePost =
                isLoggedIn &&
                Boolean(post.postId) &&
                (currentUser?.role === 'super-admin' ||
                  (currentUser?.role === 'club-admin' &&
                    post.clubId &&
                    assignedClub?._id === post.clubId))

              return (
                <PostCard
                  key={`${post.id}-${currentUserId || 'guest'}`}
                  id={post.id}
                  author={post.author}
                  authorSublabel={post.authorSublabel}
                  clubIcon={post.clubIcon}
                  username={post.username}
                  time={post.time}
                  title={post.title}
                  content={post.content}
                  likes={post.likes}
                  comments={post.comments}
                  registrationsCount={post.registrationsCount || 0}
                  type={post.type}
                  actionText={post.actionText}
                  actionUrl={post.actionUrl}
                  clubCategory={post.clubCategory}
                  imageSrc={post.imageUrl || post.imageSrc || post.image}
                  videoSrc={post.videoUrl || post.videoSrc || post.video}
                  eventDate={post.eventDate}
                  eventTime={post.eventTime}
                  eventLocation={post.eventLocation}
                  isRegistrationClosed={post.isClosed}
                  isAlreadyRegistered={Boolean(matchedReg)}
                  myRegistrationStatus={matchedReg?.status || ''}
                  canManage={canManagePost}
                  registrationType={post.registrationType || 'single'}
                  isLiked={post.isLiked}
                  onPostUpdated={handlePostUpdated}
                  onPostDeleted={handlePostDeleted}
                  onRegister={() => {
                    if (onRegister) {
                      onRegister({
                        clubName: post.author,
                        eventName: post.title || post.content.split('\n')[0] || `${post.author} Post`,
                        registrationType: post.registrationType || 'single',
                        isClosed: post.isClosed,
                        postId: post.postId || null,
                        eventId: post.eventId || null
                      })
                    }
                  }}
                />
              )
            })
          ) : (
            <div className="empty-feed-card">
              <span>🎪</span>
              <h4>No posts in this category yet!</h4>
              <p>Be the first club admin to post an event or announcement here.</p>
            </div>
          )}
        </section>
      </section>

      {/* RIGHT SIDEBAR: UPCOMING IMPORTANT EVENTS */}
      <aside className="important-events-sidebar">
        <div className="important-events-card">
          <div className="important-events-header">
            <div>
              <span className="important-events-icon">📢</span>
              <h3>Upcoming Schedules</h3>
            </div>
            <button className="view-all-events-btn" onClick={() => navigate('/clubs')}>
              View All →
            </button>
          </div>

          <div className="important-events-list">
            {(backendEvents !== null ? backendEvents : importantEvents).map((event) => (
              <div key={event.id} className="important-event-item">
                <div className="important-event-date">
                  <span className="event-date-number">{event.date}</span>
                  {event.month && <span className="event-date-month">{event.month}</span>}
                </div>

                <div className="important-event-details">
                  <span className={`important-event-category ${event.category.toLowerCase()}`}>
                    {event.category}
                  </span>
                  <h4>{event.title}</h4>
                  <div className="important-event-info">
                    <span>◷ {event.time}</span>
                    <span>📍 {event.location}</span>
                  </div>
                </div>

                <span className="important-event-arrow">›</span>
              </div>
            ))}
          </div>

          <div className="stay-updated-card">
            <span className="stay-updated-icon">📅</span>
            <div>
              <h4>Fergusson Campus Sync</h4>
              <p>Live event schedules, team registrations & match fixtures.</p>
            </div>
          </div>
        </div>
      </aside>
    </main>
  )
}

export default Home