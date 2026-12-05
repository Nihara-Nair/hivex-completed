import { useState, useEffect } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { clubs as defaultClubs } from '../data/clubs'
import {
  clubsApi,
  postsApi,
  eventsApi,
  registrationsApi,
  queriesApi,
  notificationsApi
} from '../services/api'
import { getLoggedInStudent, isUserLoggedIn } from '../utils/auth'
import CertificateModal from '../components/CertificateModal'
import LiveScoreWidget from '../components/LiveScoreWidget'
import './ClubAdmin.css'

function ClubAdmin() {
  const { clubId: urlClubId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const loggedUser = getLoggedInStudent()
  const currentUserId = loggedUser?._id || loggedUser?.id

  // Backend clubs state
  const [backendClubs, setBackendClubs] = useState([])
  const [clubQueries, setClubQueries] = useState([])
  const [replyDrafts, setReplyDrafts] = useState({})
  const [joinRequests, setJoinRequests] = useState([])
  const [processingRequestId, setProcessingRequestId] = useState(null)

  // Selected Club (default to url parameter or first club)
  const [selectedClubId, setSelectedClubId] = useState(urlClubId || 'basketball')
  const matchedBackendClub = backendClubs.find(
    (bc) => bc.username?.toLowerCase() === selectedClubId?.toLowerCase() || bc._id === selectedClubId
  )
  const matchedDefaultClub = defaultClubs.find((c) => c.id === selectedClubId)
  const currentClub = matchedBackendClub
    ? {
        id: matchedBackendClub.username || matchedBackendClub._id,
        name: matchedBackendClub.name,
        icon: matchedBackendClub.icon || matchedDefaultClub?.icon || '🎪',
        category: matchedBackendClub.category || matchedDefaultClub?.category || 'general'
      }
    : matchedDefaultClub || defaultClubs[0]

  const currentBackendClub = backendClubs.find(
    (bc) =>
      bc.username?.toLowerCase() === selectedClubId?.toLowerCase() ||
      bc.name?.toLowerCase() === currentClub?.name?.toLowerCase()
  )

  const assignedBackendClub = backendClubs.find(
    (bc) =>
      currentUserId &&
      (bc.adminId?._id === currentUserId || bc.adminId === currentUserId)
  )

  const isAuthorizedForClub =
    loggedUser?.role === 'super-admin' ||
    (loggedUser?.role === 'club-admin' &&
      currentBackendClub &&
      (currentBackendClub.adminId?._id === currentUserId ||
        currentBackendClub.adminId === currentUserId))

  // Update URL when club switcher changes
  const handleClubChange = (newClubId) => {
    setSelectedClubId(newClubId)
    navigate(`/club-admin/${newClubId}`)
  }

  // Navigation Tabs: 'overview', 'media-studio', 'events-fests', 'registrations', 'members', 'attendance', 'live-sports', 'profile'
  const activeTab = searchParams.get('tab') || 'overview'
  const setActiveTab = (tab) => {
    setSearchParams(tab && tab !== 'overview' ? { tab } : {}, { replace: true })
  }

  // Club Admin Profile Information
  const adminProfile = {
    name: loggedUser?.name || 'Prof. Ramesh Patil',
    email: loggedUser?.email || 'clubadmin@fergusson.edu',
    role:
      loggedUser?.role === 'super-admin'
        ? 'Super Administrator'
        : loggedUser?.role === 'club-admin'
        ? 'Assigned Club Administrator'
        : 'Club Incharge & Fest Administrator',
    college: 'Fergusson College (Autonomous), Pune',
    assignedClub: assignedBackendClub?.name || currentClub.name
  }

  // 1. STATE: Club Posts & Media (LocalStorage backed)
  const [posts, setPosts] = useState(() => {
    const saved = localStorage.getItem(`hivex-club-posts-${selectedClubId}`)
    if (saved) {
      try { return JSON.parse(saved) } catch {}
    }
    return [
      {
        id: 1,
        type: 'event',
        title: `${currentClub.name} Tournament 🏆`,
        content: `Official team registrations for the annual inter-collegiate championship. Register your squad now.`,
        eventDate: 'OCT 18, 2026',
        eventTime: '04:00 PM',
        eventLocation: 'Fergusson College Main Gymkhana',
        imageUrl: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800&auto=format&fit=crop&q=60',
        videoUrl: '',
        registrationType: selectedClubId === 'basketball' || selectedClubId === 'volleyball' ? 'team' : 'single',
        actionText: selectedClubId === 'basketball' || selectedClubId === 'volleyball' ? 'Register Team Now' : 'Register Now',
        date: 'OCT 04, 2026',
        isClosed: false
      },
      {
        id: 2,
        type: 'volunteer',
        title: 'Volunteer Crew Recruitment 🤝',
        content: 'We are seeking dedicated student volunteers for event logistics, court management and media coverage.',
        imageUrl: '',
        videoUrl: '',
        registrationType: 'volunteer',
        actionText: 'Register as Volunteer',
        date: 'OCT 05, 2026',
        isClosed: false
      }
    ]
  })

  // 2. STATE: Club Events & Fests
  const [eventsList, setEventsList] = useState(() => {
    const saved = localStorage.getItem(`hivex-att-events-${selectedClubId}`)
    if (saved) {
      try { return JSON.parse(saved) } catch {}
    }
    return [
      {
        id: `ev-${selectedClubId}-1`,
        title: `${currentClub.name} Championship Trials & Tournament`,
        date: 'OCT 18, 2026',
        time: '04:00 PM',
        location: 'Fergusson College Gymkhana Ground',
        type: 'Group Sports Competition',
        registrationType: 'team',
        maxSlots: 16
      },
      {
        id: `ev-${selectedClubId}-2`,
        title: `${currentClub.name} Annual Fest Showcase`,
        date: 'OCT 24, 2026',
        time: '10:00 AM',
        location: 'Fergusson Main Sports Arena',
        type: 'Fest Event',
        registrationType: 'single',
        maxSlots: 50
      }
    ]
  })

  // Selected Event for Attendance
  const [selectedEventId, setSelectedEventId] = useState(() => eventsList[0]?.id || `ev-${selectedClubId}-1`)

  // 3. STATE: Closed / Locked Events
  const [closedEvents, setClosedEvents] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hivex-closed-events') || '[]')
    } catch {
      return []
    }
  })

  // 4. STATE: Student Registrations for this Club
  const [registrations, setRegistrations] = useState(() => {
    const allRegs = JSON.parse(localStorage.getItem('hivex-registrations') || '[]')
    const clubRegs = allRegs.filter((r) => r.clubName === currentClub.name)
    if (clubRegs.length > 0) return clubRegs

    // Default sample entries with rich team member & ticket examples
    return [
      {
        id: 101,
        name: 'Rahul Sharma',
        rollNumber: 'FC2024CS101',
        email: 'student@fergusson.edu',
        year: '3rd Year B.Sc',
        className: 'B.Sc Computer Science Div A',
        phone: '+91 9823011223',
        eventName: eventsList[0]?.title || 'Championship Tournament',
        registrationType: 'team',
        teamName: 'Fergusson Spikers',
        teamMembers: [
          { id: 1, name: 'Aditya Kulkarni', rollNumber: 'FC2024CS108', className: 'SY B.Sc CS Div B', role: 'Attacker' },
          { id: 2, name: 'Siddharth Joshi', rollNumber: 'FC2024CS112', className: 'TY B.Sc CS Div A', role: 'Setter' },
          { id: 3, name: 'Varun Mane', rollNumber: 'FC2024CS115', className: 'SY B.Sc Stats', role: 'Libero' }
        ],
        clubName: currentClub.name,
        status: 'pending',
        submittedAt: new Date().toISOString()
      },
      {
        id: 102,
        name: 'Aditi Deshmukh',
        rollNumber: 'FC2024EC052',
        email: 'aditi.d@student.edu',
        year: '2nd Year B.A',
        className: 'SY B.A Economics Div C',
        phone: '+91 9765432109',
        eventName: eventsList[0]?.title || 'Championship Tournament',
        registrationType: 'volunteer',
        clubName: currentClub.name,
        status: 'approved',
        submittedAt: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: 103,
        name: 'Karthik Menon',
        rollNumber: 'FC2024ME018',
        email: 'karthik.m@student.edu',
        year: '1st Year B.Com',
        className: 'FY B.Com Div B',
        phone: '+91 9423876543',
        eventName: eventsList[0]?.title || 'Championship Tournament',
        registrationType: 'single',
        clubName: currentClub.name,
        status: 'pending',
        submittedAt: new Date().toISOString()
      }
    ]
  })

  // 5. STATE: Live Sports Score Controller (Updated by Sports Admin)
  const [liveScoreForm, setLiveScoreForm] = useState(() => {
    try {
      const saved = localStorage.getItem('hivex-live-sports-score')
      if (saved) return JSON.parse(saved)
    } catch {}
    return {
      isLive: true,
      sport: 'football',
      tournament: 'Fergusson Inter-Collegiate Cup 2026',
      matchTitle: 'Men’s Football Semi-Final',
      team1: 'Fergusson FC',
      score1: 2,
      team2: 'SPPU Tigers',
      score2: 1,
      status: '2nd Half • 78’',
      venue: 'Main Gymkhana Sports Ground',
      lastUpdated: 'Just now'
    }
  })

  // 6. STATE: Attendance & Certification Sheet for Events
  const [attendanceSheets, setAttendanceSheets] = useState(() => {
    const saved = localStorage.getItem(`hivex-attendance-${selectedClubId}`)
    if (saved) {
      try { return JSON.parse(saved) } catch {}
    }
    const defaultId = eventsList[0]?.id || `ev-${selectedClubId}-1`
    return {
      [defaultId]: [
        {
          id: 'att-1',
          name: 'Rahul Sharma',
          rollNumber: 'FC2024CS101',
          email: 'student@fergusson.edu',
          year: '3rd Year B.Sc',
          role: 'Winner',
          present: true,
          certified: true,
          certificateId: `FC-HIVEX-${selectedClubId.toUpperCase()}-101`,
          certifiedAt: new Date(Date.now() - 86400000).toISOString(),
          certificateTitle: 'Certificate of Excellence (1st Place Winner)',
          remarks: 'Outstanding athletic skills and sportsmanship in the championship final.'
        },
        {
          id: 'att-2',
          name: 'Aditi Deshmukh',
          rollNumber: 'FC2024EC052',
          email: 'aditi.d@student.edu',
          year: '2nd Year B.A',
          role: 'Volunteer',
          present: true,
          certified: true,
          certificateId: `FC-HIVEX-${selectedClubId.toUpperCase()}-102`,
          certifiedAt: new Date(Date.now() - 86400000).toISOString(),
          certificateTitle: 'Certificate of Volunteering & Service',
          remarks: 'Commendable dedication in managing score desk and court coordination.'
        }
      ]
    }
  })

  // 7. STATE: Club Members & Followers (Accepted Students)
  const [clubMembers, setClubMembers] = useState([])

  // 8. STATE: Club Notifications
  const [clubNotifications, setClubNotifications] = useState(() => {
    try {
      const all = JSON.parse(localStorage.getItem('hivex-notifications') || '[]')
      return all.filter((n) => n.clubId === selectedClubId || n.clubName === currentClub.name)
    } catch {
      return []
    }
  })

  // Sync state when selectedClubId or URL changes or storage fires
  useEffect(() => {
    if (urlClubId && urlClubId !== selectedClubId) {
      setSelectedClubId(urlClubId)
    }
  }, [urlClubId])

  useEffect(() => {
    let isMounted = true
    const loadBackendClubs = async () => {
      try {
        const list = await clubsApi.getAll()
        if (!isMounted || !Array.isArray(list)) return
        setBackendClubs(list)

        if (!urlClubId && loggedUser?.role === 'club-admin') {
          const assigned = list.find(
            (bc) => bc.adminId?._id === currentUserId || bc.adminId === currentUserId
          )
          if (assigned) {
            setSelectedClubId(assigned.username || assigned._id)
          }
        } else if (
          list.length > 0 &&
          !list.some(
            (bc) =>
              bc.username?.toLowerCase() === selectedClubId?.toLowerCase() ||
              bc._id === selectedClubId
          )
        ) {
          setSelectedClubId(list[0].username || list[0]._id)
        }
      } catch (err) {
        console.warn('Could not load backend clubs for ClubAdmin:', err)
      }
    }
    loadBackendClubs()
    window.addEventListener('focus', loadBackendClubs)
    window.addEventListener('hivex-clubs-updated', loadBackendClubs)
    window.addEventListener('hivex-join-requests-updated', loadBackendClubs)
    return () => {
      isMounted = false
      window.removeEventListener('focus', loadBackendClubs)
      window.removeEventListener('hivex-clubs-updated', loadBackendClubs)
      window.removeEventListener('hivex-join-requests-updated', loadBackendClubs)
    }
  }, [])

  const formatMemberClass = (m) => {
    const parts = [m?.year, m?.course, m?.division ? `Div ${m.division}` : ''].filter(Boolean)
    return parts.join(' • ') || 'Fergusson Student'
  }

  useEffect(() => {
    const mergeUniqueLocalMembers = (baseMembers, candidateList) => {
      if (!Array.isArray(candidateList)) return baseMembers
      const extraLocal = candidateList.filter(
        (lm) =>
          lm.isManual &&
          !lm.backendId &&
          !baseMembers.some(
            (bm) =>
              (bm.email && lm.email && bm.email.toLowerCase() === lm.email.toLowerCase()) ||
              (bm.id && lm.id && bm.id === lm.id)
          )
      )
      return [...baseMembers, ...extraLocal]
    }

    const reloadClubData = () => {
      // 1. Posts
      const savedPosts = localStorage.getItem(`hivex-club-posts-${selectedClubId}`)
      if (savedPosts) {
        try { setPosts(JSON.parse(savedPosts)) } catch {}
      }

      // 2. Events
      const savedEvents = localStorage.getItem(`hivex-att-events-${selectedClubId}`)
      if (savedEvents) {
        try { setEventsList(JSON.parse(savedEvents)) } catch {}
      }

      // 3. Registrations (preserve backend entries while merging localStorage entries)
      const allRegs = JSON.parse(localStorage.getItem('hivex-registrations') || '[]')
      const clubRegs = allRegs.filter((r) => r.clubName === currentClub.name)
      if (clubRegs.length > 0) {
        setRegistrations((prev) => {
          const backendOnly = prev.filter((r) => r.backendId)
          const localOnly = clubRegs.filter(
            (lr) =>
              !backendOnly.some(
                (br) =>
                  br.email?.toLowerCase() === lr.email?.toLowerCase() &&
                  br.eventName?.toLowerCase() === lr.eventName?.toLowerCase()
              )
          )
          return [...backendOnly, ...localOnly]
        })
      }

      // 4. Members (preserve backend entries while merging manual local entries)
      const savedMembers = localStorage.getItem(`hivex-club-members-${selectedClubId}`)
      if (savedMembers) {
        try {
          const parsed = JSON.parse(savedMembers)
          if (Array.isArray(parsed) && parsed.length > 0) {
            setClubMembers((prev) => mergeUniqueLocalMembers(prev.filter((m) => m.backendId), parsed))
          }
        } catch {
          // ignore malformed local members cache
        }
      }

      // 5. Attendance
      const savedAtt = localStorage.getItem(`hivex-attendance-${selectedClubId}`)
      if (savedAtt) {
        try { setAttendanceSheets(JSON.parse(savedAtt)) } catch {}
      }

      // 6. Notifications
      const allNotifs = JSON.parse(localStorage.getItem('hivex-notifications') || '[]')
      setClubNotifications(allNotifs.filter((n) => n.clubId === selectedClubId || n.clubName === currentClub.name))
    }

    const loadBackendClubData = async () => {
      if (!currentBackendClub) return

      // Merge real members from backend club document + manually added members
      if (isAuthorizedForClub && Array.isArray(currentBackendClub.members)) {
        const mappedMembers = currentBackendClub.members
          .filter((m) => m && typeof m === 'object' && m.name)
          .map((m) => ({
            id: m._id,
            backendId: m._id,
            name: m.name,
            email: m.email || '',
            rollNumber: m.rollNumber || 'N/A',
            className: formatMemberClass(m),
            joinedAt: currentBackendClub.updatedAt || new Date().toISOString(),
            role: 'Active Member'
          }))
        let savedLocalMembers
        try {
          savedLocalMembers = JSON.parse(localStorage.getItem(`hivex-club-members-${selectedClubId}`) || '[]')
        } catch {
          savedLocalMembers = []
        }
        setClubMembers(mergeUniqueLocalMembers(mappedMembers, savedLocalMembers))
      } else {
        setClubMembers([])
      }

      // Fetch club posts from backend
      try {
        const backendPosts = await postsApi.getByClub(currentBackendClub._id)
        if (Array.isArray(backendPosts)) {
          const mappedPosts = backendPosts.map((p) => ({
            id: p._id,
            backendId: p._id,
            type: p.type || 'general',
            registrationType: p.registrationType || '',
            title: p.title,
            content: p.content,
            eventDate: p.eventDate || '',
            eventTime: p.eventTime || '',
            eventLocation: p.eventLocation || '',
            imageUrl: p.image || '',
            videoUrl: p.video || '',
            actionText: p.actionText || '',
            date: p.createdAt ? new Date(p.createdAt).toLocaleDateString() : 'Recently',
            isClosed: Boolean(p.isClosed)
          }))
          setPosts((prev) => {
            const localOnly = prev.filter((lp) => !lp.backendId)
            return [...mappedPosts, ...localOnly]
          })
        }
      } catch (err) {
        console.warn('Could not load backend posts for club:', err)
      }

      // Fetch club events from backend
      let loadedBackendEvents = []
      try {
        const backendEvs = await eventsApi.getByClub(currentBackendClub._id)
        if (Array.isArray(backendEvs)) {
          loadedBackendEvents = backendEvs
          const mappedEvents = backendEvs.map((ev) => ({
            id: ev._id,
            backendId: ev._id,
            title: ev.title,
            date: ev.date || 'TBA',
            time: ev.time || 'TBA',
            location: ev.location || 'Campus',
            type: 'Club Event',
            registrationType: 'single',
            maxSlots: 50
          }))
          setEventsList((prev) => {
            const localOnly = prev.filter(
              (le) =>
                !le.backendId &&
                !mappedEvents.some(
                  (be) => be.title?.toLowerCase() === le.title?.toLowerCase()
                )
            )
            return [...mappedEvents, ...localOnly]
          })
        }
      } catch (err) {
        console.warn('Could not load backend events for club:', err)
      }

      // If authorized for this club, fetch backend event & post/volunteer registrations & queries
      if (isAuthorizedForClub && isUserLoggedIn()) {
        try {
          const [clubRegList, ...allRegResponses] = await Promise.all([
            registrationsApi.getByClub(currentBackendClub._id).catch(() => []),
            ...loadedBackendEvents.map((ev) =>
              registrationsApi.getByEvent(ev._id).catch(() => [])
            )
          ])
          const combinedRaw = [...(Array.isArray(clubRegList) ? clubRegList : []), ...allRegResponses.flat()]
          const uniqueMap = new Map()
          combinedRaw.forEach((r) => {
            if (r?._id && !uniqueMap.has(r._id)) {
              uniqueMap.set(r._id, r)
            }
          })
          const flattenedRegs = Array.from(uniqueMap.values()).map((r) => ({
            id: r._id,
            backendId: r._id,
            studentUserId: r.studentId?._id || r.studentId || null,
            eventId: r.eventId?._id,
            postId: r.postId?._id || null,
            eventName:
              r.eventId?.title ||
              r.postId?.title ||
              (r.postId?.content ? r.postId.content.slice(0, 50) : 'Club Post'),
            clubName: currentBackendClub.name,
            name: r.name,
            rollNumber: r.rollNumber,
            email: r.email,
            year: r.year,
            className: r.className || r.division,
            phone: r.phone || '',
            message: r.message || '',
            registrationType: r.registrationType || 'single',
            teamName: r.teamName || '',
            teamMembers: Array.isArray(r.teamMembers) ? r.teamMembers : [],
            ticketCount: r.ticketCount || 1,
            passCategory: r.passCategory || '',
            status: r.status || 'pending',
            submittedAt: r.createdAt
          }))

          setRegistrations((prev) => {
            const localOnly = prev.filter(
              (lr) =>
                !lr.backendId &&
                lr.id > 1000 &&
                !flattenedRegs.some(
                  (br) =>
                    br.email?.toLowerCase() === lr.email?.toLowerCase() &&
                    br.eventName?.toLowerCase() === lr.eventName?.toLowerCase()
                )
            )
            return [...flattenedRegs, ...localOnly]
          })
        } catch (err) {
          console.warn('Could not fetch backend event registrations:', err)
        }

        try {
          const qList = await queriesApi.getByClub(currentBackendClub._id)
          if (Array.isArray(qList)) {
            setClubQueries(qList)
          }
        } catch (err) {
          console.warn('Could not fetch club queries:', err)
        }

        try {
          const reqList = await clubsApi.getJoinRequests(currentBackendClub._id)
          if (Array.isArray(reqList)) {
            setJoinRequests(reqList)
          }
        } catch (err) {
          console.warn('Could not fetch club join requests:', err)
        }

        try {
          const myNotifs = await notificationsApi.getMy()
          if (Array.isArray(myNotifs)) {
            const relevant = myNotifs
              .filter(
                (n) =>
                  n.clubId?._id === currentBackendClub._id ||
                  n.clubId === currentBackendClub._id
              )
              .map((n) => ({
                id: n._id,
                backendId: n._id,
                queryId: n.queryId?._id || n.queryId || null,
                joinRequestId: n.joinRequestId?._id || n.joinRequestId || null,
                title: n.title,
                desc: n.description,
                type: n.type,
                unread: !n.isRead,
                createdAt: n.createdAt
              }))
            setClubNotifications(relevant)
          }
        } catch (err) {
          console.warn('Could not fetch admin notifications:', err)
        }
      } else {
        setClubQueries([])
        setJoinRequests([])
      }
    }

    reloadClubData()
    loadBackendClubData()
    window.addEventListener('storage', reloadClubData)
    window.addEventListener('focus', loadBackendClubData)
    window.addEventListener('hivex-member-joined', reloadClubData)
    window.addEventListener('hivex-join-requests-updated', loadBackendClubData)
    window.addEventListener('hivex-registration-submitted', reloadClubData)
    return () => {
      window.removeEventListener('storage', reloadClubData)
      window.removeEventListener('focus', loadBackendClubData)
      window.removeEventListener('hivex-member-joined', reloadClubData)
      window.removeEventListener('hivex-join-requests-updated', loadBackendClubData)
      window.removeEventListener('hivex-registration-submitted', reloadClubData)
    }
  }, [selectedClubId, currentClub.name, currentBackendClub?._id, currentBackendClub?.members?.length, isAuthorizedForClub])

  // Media Studio Post Form State
  const [mediaPostForm, setMediaPostForm] = useState({
    title: '',
    type: 'event',
    registrationType: selectedClubId === 'basketball' || selectedClubId === 'volleyball' ? 'team' : 'single',
    isClosed: false,
    content: '',
    eventDate: '',
    eventTime: '',
    eventLocation: '',
    imageUrl: '',
    videoUrl: ''
  })
  const [imagePreview, setImagePreview] = useState('')
  const [videoPreview, setVideoPreview] = useState('')

  // New Event Form State
  const [showEventModal, setShowEventModal] = useState(false)
  const [newEventForm, setNewEventForm] = useState({
    title: '',
    date: '',
    time: '',
    location: '',
    type: 'Competition',
    registrationType: 'team',
    maxSlots: 20
  })

  // Attendance Filter & Search
  const [attSearch, setAttSearch] = useState('')
  const [attRoleFilter, setAttRoleFilter] = useState('all')
  const [attStatusFilter, setAttStatusFilter] = useState('all')
  const [showAddAttendeeModal, setShowAddAttendeeModal] = useState(false)
  const [newAttendee, setNewAttendee] = useState({
    name: '',
    rollNumber: '',
    email: '',
    year: '1st Year',
    role: 'Participant'
  })

  // Member Management State
  const [memberSearch, setMemberSearch] = useState('')
  const [showAddMemberModal, setShowAddMemberModal] = useState(false)
  const [newMemberForm, setNewMemberForm] = useState({
    name: '',
    rollNumber: '',
    className: '',
    email: '',
    role: 'Active Member'
  })

  // Certificate Modal State
  const [certModal, setCertModal] = useState({
    isOpen: false,
    mode: 'view',
    student: null,
    eventData: null
  })

  // Toast notifications
  const [toastMessage, setToastMessage] = useState('')
  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(''), 3500)
  }

  // Synchronize localStorage
  const savePosts = (newPosts) => {
    setPosts(newPosts)
    localStorage.setItem(`hivex-club-posts-${selectedClubId}`, JSON.stringify(newPosts))
  }

  const saveEvents = (newEvents) => {
    setEventsList(newEvents)
    localStorage.setItem(`hivex-att-events-${selectedClubId}`, JSON.stringify(newEvents))
  }

  const saveAttendance = (newAttendance) => {
    setAttendanceSheets(newAttendance)
    localStorage.setItem(`hivex-attendance-${selectedClubId}`, JSON.stringify(newAttendance))
  }

  const saveMembers = (newMembers) => {
    setClubMembers(newMembers)
    const manualOnly = newMembers.filter((m) => m.isManual)
    localStorage.setItem(`hivex-club-members-${selectedClubId}`, JSON.stringify(manualOnly))
    window.dispatchEvent(new Event('storage'))
  }

  const handleRemoveMember = async (member) => {
    const memberId = member.id
    const memberName = member.name
    if (!window.confirm(`Remove ${memberName} from ${currentClub.name} members roster?`)) {
      return
    }

    if (currentBackendClub?._id && member.backendId && isUserLoggedIn()) {
      try {
        await clubsApi.removeMember(currentBackendClub._id, member.backendId)
        setBackendClubs((prev) =>
          prev.map((bc) =>
            bc._id === currentBackendClub._id
              ? {
                  ...bc,
                  members: (bc.members || []).filter(
                    (m) => (m?._id || m)?.toString() !== member.backendId.toString()
                  ),
                  memberCount: Math.max(0, (bc.memberCount ?? bc.members?.length ?? 1) - 1)
                }
              : bc
          )
        )
        setJoinRequests((prev) =>
          prev.filter(
            (r) => (r.studentId?._id || r.studentId)?.toString() !== member.backendId.toString()
          )
        )
        window.dispatchEvent(new Event('hivex-clubs-updated'))
        window.dispatchEvent(new Event('hivex-join-requests-updated'))
      } catch (err) {
        alert(err?.message || 'Failed to remove member from server.')
        return
      }
    }

    const updated = clubMembers.filter((m) => m.id !== memberId)
    saveMembers(updated)
    showToast(`Member ${memberName} removed from club roster.`)
  }

  const handleRespondJoinRequest = async (reqItem, status) => {
    if (!reqItem?._id || processingRequestId) return
    const studentName = reqItem.studentId?.name || 'Student'

    try {
      setProcessingRequestId(reqItem._id)
      const res = await clubsApi.respondToJoinRequest(reqItem._id, status)

      setJoinRequests((prev) =>
        prev.map((r) =>
          r._id === reqItem._id
            ? res?.joinRequest || { ...r, status, reviewedAt: new Date().toISOString() }
            : r
        )
      )

      if (status === 'accepted') {
        if (res?.club && Array.isArray(res.club.members)) {
          setBackendClubs((prev) =>
            prev.map((bc) => (bc._id === res.club._id ? res.club : bc))
          )
          const mapped = res.club.members
            .filter((m) => m && typeof m === 'object' && m.name)
            .map((m) => ({
              id: m._id,
              backendId: m._id,
              name: m.name,
              email: m.email || '',
              rollNumber: m.rollNumber || 'N/A',
              className: formatMemberClass(m),
              joinedAt: res.club.updatedAt || new Date().toISOString(),
              role: 'Active Member'
            }))
          setClubMembers((prev) => [...mapped, ...prev.filter((pm) => pm.isManual)])
        } else if (reqItem.studentId) {
          const s = reqItem.studentId
          const sid = s._id || s
          setClubMembers((prev) => {
            if (prev.some((m) => m.backendId === sid || m.id === sid)) return prev
            return [
              {
                id: sid,
                backendId: sid,
                name: s.name || 'Student Member',
                email: s.email || '',
                rollNumber: s.rollNumber || 'N/A',
                className: formatMemberClass(s),
                joinedAt: new Date().toISOString(),
                role: 'Active Member'
              },
              ...prev
            ]
          })
        }
        showToast(`✓ Accepted ${studentName}! Their name has been added under Club Members.`)
      } else {
        showToast(`✕ Rejected join request from ${studentName}. Student notified.`)
      }

      setClubNotifications((prev) =>
        prev.map((n) => (n.joinRequestId === reqItem._id ? { ...n, unread: false } : n))
      )
      window.dispatchEvent(new Event('hivex-clubs-updated'))
      window.dispatchEvent(new Event('hivex-join-requests-updated'))
      window.dispatchEvent(new Event('hivex-notifications-updated'))
    } catch (err) {
      alert(
        err?.message ||
          `Failed to ${status === 'accepted' ? 'accept' : 'reject'} join request.`
      )
    } finally {
      setProcessingRequestId(null)
    }
  }

  const pendingJoinRequests = joinRequests.filter((r) => r.status === 'pending')
  const reviewedJoinRequests = joinRequests.filter((r) => r.status !== 'pending')

  const handleAddManualMember = (e) => {
    e.preventDefault()
    if (!newMemberForm.name.trim() || !newMemberForm.email.trim()) {
      alert('Please provide member name and email.')
      return
    }

    const memberObj = {
      id: `mem-${Date.now()}`,
      isManual: true,
      name: newMemberForm.name,
      rollNumber: newMemberForm.rollNumber || 'FC2024CS' + Math.floor(100 + Math.random() * 900),
      className: newMemberForm.className || 'Student',
      email: newMemberForm.email,
      role: newMemberForm.role || 'Active Member',
      joinedAt: new Date().toISOString()
    }

    const updated = [memberObj, ...clubMembers]
    saveMembers(updated)
    setNewMemberForm({
      name: '',
      rollNumber: '',
      className: '',
      email: '',
      role: 'Active Member'
    })
    setShowAddMemberModal(false)
    showToast(`✓ ${memberObj.name} added to ${currentClub.name}!`)
  }

  const handleExportMembersList = () => {
    if (clubMembers.length === 0) {
      showToast('No members to export.')
      return
    }
    const header = `=== ${currentClub.name.toUpperCase()} MEMBERS ROSTER ===\nTotal Members: ${clubMembers.length}\nGenerated: ${new Date().toLocaleString()}\n\n`
    const rows = clubMembers
      .map(
        (m, i) =>
          `${i + 1}. ${m.name} | Roll: ${m.rollNumber || 'N/A'} | Class: ${m.className || 'Student'} | Email: ${m.email} | Joined: ${new Date(m.joinedAt || Date.now()).toLocaleDateString()}`
      )
      .join('\n')

    navigator.clipboard.writeText(header + rows)
    showToast('📋 Club members roster copied to clipboard!')
  }

  // Filtered Members
  const filteredMembers = clubMembers.filter((m) => {
    const q = memberSearch.toLowerCase()
    return (
      m.name?.toLowerCase().includes(q) ||
      m.rollNumber?.toLowerCase().includes(q) ||
      m.className?.toLowerCase().includes(q) ||
      m.email?.toLowerCase().includes(q) ||
      m.role?.toLowerCase().includes(q)
    )
  })

  // Active Event attendees helper
  const activeEvent = eventsList.find((e) => e.id === selectedEventId) || eventsList[0]
  const currentAttendees = attendanceSheets[activeEvent?.id] || []

  // ── 1. MEDIA STUDIO: POST & MEDIA PUBLISHING WITH REGISTRATION CONTROLS ──
  const handleImageFilePick = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      alert('Image must be smaller than 10 MB.')
      return
    }

    const reader = new FileReader()
    reader.onerror = () => alert('Could not read the selected image.')
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => {
        setImagePreview(reader.result)
        setMediaPostForm((prev) => ({ ...prev, imageUrl: reader.result }))
      }
      img.onload = () => {
        const MAX = 1200
        const scale = Math.min(1, MAX / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        const compressed = canvas.toDataURL('image/jpeg', 0.82)
        setImagePreview(compressed)
        setMediaPostForm((prev) => ({ ...prev, imageUrl: compressed }))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  }

  const handleVideoFilePick = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('video/')) {
      alert('Please select a valid video file.')
      return
    }
    if (file.size > 6 * 1024 * 1024) {
      alert('Video file is larger than 6 MB. Please pick a shorter clip (<= 6 MB) or paste a YouTube / MP4 video link below.')
      e.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onerror = () => alert('Could not read the selected video.')
    reader.onload = () => {
      setVideoPreview(reader.result)
      setMediaPostForm((prev) => ({ ...prev, videoUrl: reader.result }))
    }
    reader.readAsDataURL(file)
  }

  const handlePublishPost = async (e) => {
    e.preventDefault()
    if (mediaPostForm.type !== 'general' && !mediaPostForm.title.trim()) {
      alert('Please provide a title for this post.')
      return
    }
    if (!mediaPostForm.content.trim()) {
      alert('Please provide a post description.')
      return
    }

    // Determine button action text based on registration type
    let btnText = ''
    if (mediaPostForm.registrationType === 'team') {
      btnText = 'Register Team Now'
    } else if (mediaPostForm.registrationType === 'single') {
      btnText = 'Register Now'
    } else if (mediaPostForm.registrationType === 'ticket') {
      btnText = 'Buy Ticket'
    } else if (mediaPostForm.registrationType === 'volunteer') {
      btnText = 'Register as Volunteer'
    }

    let createdBackendPost = null
    if (currentBackendClub && isUserLoggedIn()) {
      try {
        const backendType =
          mediaPostForm.type === 'registration'
            ? 'event'
            : ['announcement', 'volunteer', 'event', 'general'].includes(mediaPostForm.type)
            ? mediaPostForm.type
            : 'announcement'

        const res = await postsApi.create({
          clubId: currentBackendClub._id,
          type: backendType,
          title: mediaPostForm.title.trim(),
          content: mediaPostForm.content.trim(),
          image: mediaPostForm.imageUrl || '',
          video: mediaPostForm.videoUrl || '',
          registrationType: mediaPostForm.registrationType || '',
          actionText: btnText,
          actionUrl: '#',
          eventDate: mediaPostForm.eventDate || '',
          eventTime: mediaPostForm.eventTime || '',
          eventLocation: mediaPostForm.eventLocation || ''
        })
        if (res?.post) {
          createdBackendPost = {
            id: res.post._id,
            backendId: res.post._id,
            type: res.post.type,
            title: res.post.title,
            content: res.post.content,
            eventDate: res.post.eventDate || '',
            eventTime: res.post.eventTime || '',
            eventLocation: res.post.eventLocation || '',
            imageUrl: res.post.image || mediaPostForm.imageUrl || '',
            videoUrl: res.post.video || mediaPostForm.videoUrl || '',
            actionText: res.post.actionText || btnText,
            date: 'Just now',
            isClosed: false
          }
        }

        if (mediaPostForm.type === 'event' || mediaPostForm.type === 'registration') {
          try {
            const evRes = await eventsApi.create({
              clubId: currentBackendClub._id,
              title: mediaPostForm.title.trim(),
              description: mediaPostForm.content.trim(),
              date: mediaPostForm.eventDate || 'TBA',
              time: mediaPostForm.eventTime || 'TBA',
              location: mediaPostForm.eventLocation || 'Campus',
              registrationRequired: mediaPostForm.registrationType !== 'none'
            })
            if (evRes?.event) {
              setEventsList((prev) => [
                {
                  id: evRes.event._id,
                  backendId: evRes.event._id,
                  title: evRes.event.title,
                  date: evRes.event.date,
                  time: evRes.event.time,
                  location: evRes.event.location,
                  type: 'Club Event',
                  registrationType: mediaPostForm.registrationType || 'single',
                  maxSlots: 50
                },
                ...prev
              ])
              window.dispatchEvent(new Event('hivex-events-updated'))
            }
          } catch (evErr) {
            console.warn('Could not create matching backend event:', evErr)
          }
        }
      } catch (err) {
        alert(err?.message || 'You are not authorized to post for this club.')
        return
      }
    }

    const newPost = createdBackendPost || {
      id: Date.now(),
      ...mediaPostForm,
      actionText: btnText,
      date: 'Just now'
    }

    const updated = [newPost, ...posts]
    setPosts(updated)
    const localOnly = updated.filter((p) => !p.backendId)
    localStorage.setItem(`hivex-club-posts-${selectedClubId}`, JSON.stringify(localOnly))

    setMediaPostForm({
      title: '',
      type: 'event',
      registrationType: selectedClubId === 'basketball' || selectedClubId === 'volleyball' ? 'team' : 'single',
      isClosed: false,
      content: '',
      eventDate: '',
      eventTime: '',
      eventLocation: '',
      imageUrl: '',
      videoUrl: ''
    })
    setImagePreview('')
    setVideoPreview('')
    window.dispatchEvent(new Event('hivex-post-created'))
    showToast('📢 Post published successfully to live student feed with registration option!')
    setActiveTab('overview')
  }

  const handleDeletePost = async (post) => {
    if (post.backendId && isUserLoggedIn()) {
      try {
        await postsApi.delete(post.backendId)
      } catch (err) {
        alert(err?.message || 'Not authorized to delete this post from server.')
        return
      }
    }
    const updated = posts.filter((p) => p.id !== post.id)
    setPosts(updated)
    const localOnly = updated.filter((p) => !p.backendId)
    localStorage.setItem(`hivex-club-posts-${selectedClubId}`, JSON.stringify(localOnly))
    window.dispatchEvent(new Event('hivex-post-created'))
    showToast('Post deleted.')
  }

  const handleReplyQuery = async (queryId) => {
    const draft = (replyDrafts[queryId] || '').trim()
    if (!draft) {
      alert('Please write a reply first.')
      return
    }
    try {
      const res = await queriesApi.reply(queryId, draft)
      const updatedQuery = res?.query
      setClubQueries((prev) =>
        prev.map((q) => (q._id === queryId ? updatedQuery || { ...q, reply: draft, status: 'answered' } : q))
      )
      setReplyDrafts((prev) => ({ ...prev, [queryId]: '' }))

      const matchingNotif = clubNotifications.find(
        (n) => n.queryId === queryId && n.unread && n.backendId
      )
      if (matchingNotif) {
        notificationsApi.markAsRead(matchingNotif.backendId).catch(() => {})
        setClubNotifications((prev) =>
          prev.map((n) => (n.id === matchingNotif.id ? { ...n, unread: false } : n))
        )
        window.dispatchEvent(new Event('hivex-notifications-updated'))
      }

      showToast('💬 Reply sent to student!')
    } catch (err) {
      alert(err?.message || 'Failed to send reply.')
    }
  }

  // ── 2. CREATE NEW EVENT / FEST ──
  const handleCreateEvent = async (e) => {
    e.preventDefault()
    if (!newEventForm.title.trim() || !newEventForm.date.trim()) {
      alert('Please fill event title and date.')
      return
    }

    let createdBackendEvent = null
    if (currentBackendClub && isUserLoggedIn()) {
      try {
        const res = await eventsApi.create({
          clubId: currentBackendClub._id,
          title: newEventForm.title.trim(),
          description: newEventForm.type || 'Club Event',
          date: newEventForm.date.trim(),
          time: newEventForm.time || 'TBA',
          location: newEventForm.location || 'Campus',
          registrationRequired: true
        })
        if (res?.event) {
          createdBackendEvent = {
            id: res.event._id,
            backendId: res.event._id,
            title: res.event.title,
            date: res.event.date,
            time: res.event.time,
            location: res.event.location,
            type: newEventForm.type || 'Competition',
            registrationType: newEventForm.registrationType || 'single',
            maxSlots: newEventForm.maxSlots || 20
          }
        }
      } catch (err) {
        alert(err?.message || 'You are not authorized to create events for this club.')
        return
      }
    }

    const newEvent = createdBackendEvent || {
      id: `ev-${selectedClubId}-${Date.now()}`,
      ...newEventForm
    }

    const updated = [newEvent, ...eventsList]
    setEventsList(updated)
    const localOnly = updated.filter((ev) => !ev.backendId)
    localStorage.setItem(`hivex-att-events-${selectedClubId}`, JSON.stringify(localOnly))
    setSelectedEventId(newEvent.id)
    setShowEventModal(false)
    setNewEventForm({
      title: '',
      date: '',
      time: '',
      location: '',
      type: 'Competition',
      registrationType: 'team',
      maxSlots: 20
    })
    window.dispatchEvent(new Event('hivex-events-updated'))
    showToast(`🎪 Event "${newEvent.title}" created with dedicated attendance sheet!`)
  }

  const handleDeleteEvent = async (ev) => {
    if (!window.confirm(`Delete event "${ev.title}" from database and student views?`)) return

    if (ev.backendId && isUserLoggedIn()) {
      try {
        await eventsApi.delete(ev.backendId)
      } catch (err) {
        alert(err?.message || 'You are not authorized to delete this event.')
        return
      }
    }

    const updated = eventsList.filter((item) => item.id !== ev.id)
    setEventsList(updated)
    const localOnly = updated.filter((item) => !item.backendId)
    localStorage.setItem(`hivex-att-events-${selectedClubId}`, JSON.stringify(localOnly))
    setRegistrations((prev) => prev.filter((r) => r.eventId !== ev.id))
    if (selectedEventId === ev.id) {
      setSelectedEventId(updated[0]?.id || '')
    }
    window.dispatchEvent(new Event('hivex-events-updated'))
    showToast(`🗑️ Event "${ev.title}" deleted.`)
  }

  // ── 3. CLOSE / OPEN EVENT OR POST REGISTRATIONS (ADMIN PRIVILEGE) ──
  const handleTogglePostLock = async (post) => {
    if (post?.backendId && isUserLoggedIn()) {
      try {
        const res = await postsApi.toggleClose(post.backendId)
        const nextClosed = Boolean(res?.isClosed)
        setPosts((prev) =>
          prev.map((p) => (p.id === post.id ? { ...p, isClosed: nextClosed } : p))
        )
        window.dispatchEvent(new Event('hivex-post-created'))
        showToast(
          nextClosed
            ? `🔒 Registrations CLOSED for "${post.title || 'Post'}".`
            : `🔓 Registrations OPENED for "${post.title || 'Post'}".`
        )
        return
      } catch (err) {
        alert(err?.message || 'Failed to toggle post registration status.')
        return
      }
    }
    handleToggleEventLock(post.title || post.content)
  }

  const handleToggleEventLock = (eventTitle) => {
    let updated = []
    if (closedEvents.includes(eventTitle)) {
      updated = closedEvents.filter((t) => t !== eventTitle)
      showToast(`🔓 Registrations OPENED for "${eventTitle}".`)
    } else {
      updated = [...closedEvents, eventTitle]
      showToast(`🔒 Registrations CLOSED (Marked Full) for "${eventTitle}".`)
    }
    setClosedEvents(updated)
    localStorage.setItem('hivex-closed-events', JSON.stringify(updated))
    window.dispatchEvent(new Event('storage'))
  }

  // ── 4. STUDENT REGISTRATIONS & ATTENDANCE SYNC ──
  const handleUpdateRegistrationStatus = async (regId, newStatus) => {
    const targetReg = registrations.find((r) => r.id === regId)
    if (!targetReg) return

    if (targetReg.backendId && isUserLoggedIn()) {
      try {
        await registrationsApi.updateStatus(targetReg.backendId, newStatus)
      } catch (err) {
        alert(err?.message || 'You are not authorized to update this registration.')
        return
      }
    }

    const updatedRegs = registrations.map((r) => (r.id === regId ? { ...r, status: newStatus } : r))
    setRegistrations(updatedRegs)

    // Sync to global localStorage
    const allGlobal = JSON.parse(localStorage.getItem('hivex-registrations') || '[]')
    const updatedGlobal = allGlobal.map((r) =>
      r.id === regId ||
      (targetReg.email &&
        targetReg.eventName &&
        r.email?.toLowerCase() === targetReg.email.toLowerCase() &&
        r.eventName?.toLowerCase() === targetReg.eventName.toLowerCase())
        ? { ...r, status: newStatus }
        : r
    )
    localStorage.setItem('hivex-registrations', JSON.stringify(updatedGlobal))

    // If Approved, AUTOMATICALLY ADD TO CLUB MEMBERS & ATTENDANCE LIST!
    if (newStatus === 'approved') {
      const isAlreadyClubMember = clubMembers.some(
        (m) =>
          (targetReg.email && m.email?.toLowerCase() === targetReg.email.toLowerCase()) ||
          (targetReg.studentUserId &&
            (m.backendId === targetReg.studentUserId || m.id === targetReg.studentUserId))
      )

      if (!isAlreadyClubMember) {
        const newMember = {
          id: targetReg.studentUserId || `mem-reg-${targetReg.id || targetReg.email || 'approved'}`,
          backendId: targetReg.studentUserId || undefined,
          name: targetReg.name,
          rollNumber: targetReg.rollNumber || 'N/A',
          email: targetReg.email,
          className: targetReg.className || targetReg.year || 'Student',
          joinedAt: new Date().toISOString(),
          role: targetReg.registrationType === 'volunteer' ? 'Volunteer' : 'Active Member'
        }
        const updatedMembers = [newMember, ...clubMembers]
        setClubMembers(updatedMembers)
        const localMembersOnly = updatedMembers.filter((m) => !m.backendId)
        localStorage.setItem(`hivex-club-members-${selectedClubId}`, JSON.stringify(localMembersOnly))
        window.dispatchEvent(new Event('storage'))
      }

      if (targetReg.backendId) {
        window.dispatchEvent(new Event('hivex-clubs-updated'))
      }

      let newAttendeesToAdd = []
      if (activeEvent?.id) {
        const currentSheet = attendanceSheets[activeEvent.id] || []
        const exists = currentSheet.some((s) => s.email?.toLowerCase() === targetReg.email?.toLowerCase())

        if (!exists) {
          // Add Leader / Individual
          newAttendeesToAdd.push({
            id: `att-reg-${Date.now()}`,
            name: targetReg.name,
            rollNumber: targetReg.rollNumber || 'N/A',
            email: targetReg.email,
            year: targetReg.year || 'Student',
            role: targetReg.registrationType === 'volunteer' ? 'Volunteer' : 'Participant',
            teamName: targetReg.teamName || null,
            present: false,
            certified: false
          })

          // If team registration, also add all team members!
          if (targetReg.teamMembers && Array.isArray(targetReg.teamMembers)) {
            targetReg.teamMembers.forEach((tm, i) => {
              newAttendeesToAdd.push({
                id: `att-tm-${Date.now()}-${i}`,
                name: tm.name,
                rollNumber: tm.rollNumber || 'N/A',
                email: `${tm.rollNumber.toLowerCase()}@student.edu`,
                year: tm.className || 'Student',
                role: 'Participant',
                teamName: targetReg.teamName,
                present: false,
                certified: false
              })
            })
          }

          saveAttendance({
            ...attendanceSheets,
            [activeEvent.id]: [...newAttendeesToAdd, ...currentSheet]
          })
        }
      }

      showToast(
        targetReg.registrationType === 'team'
          ? `✓ Team "${targetReg.teamName}" approved! Added ${targetReg.name} to Club Members & ${newAttendeesToAdd.length} squad members to attendance.`
          : `✓ Registration approved! ${targetReg.name} added to Club Members.`
      )
    } else {
      showToast(`Registration marked as ${newStatus}.`)
    }
  }

  // ── 5. LIVE SPORTS SCORE BROADCASTER (SPORTS ADMIN PANEL) ──
  const handleScoreChange = (team, delta) => {
    setLiveScoreForm((prev) => {
      const newScore1 = team === 1 ? Math.max(0, (prev.score1 || 0) + delta) : prev.score1
      const newScore2 = team === 2 ? Math.max(0, (prev.score2 || 0) + delta) : prev.score2
      return {
        ...prev,
        score1: newScore1,
        score2: newScore2
      }
    })
  }

  const handleBroadcastLiveScore = (e) => {
    if (e) e.preventDefault()
    const updatedData = {
      ...liveScoreForm,
      lastUpdated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
    localStorage.setItem('hivex-live-sports-score', JSON.stringify(updatedData))
    window.dispatchEvent(new Event('hivex-score-updated'))
    window.dispatchEvent(new Event('storage'))
    showToast('⚡ Live sports score broadcasted to student feed in real-time!')
  }

  // ── 6. ATTENDANCE & CERTIFICATION CONTROLS ──
  const handleMarkPresent = (studentId) => {
    const updated = currentAttendees.map((s) => (s.id === studentId ? { ...s, present: true } : s))
    saveAttendance({ ...attendanceSheets, [activeEvent.id]: updated })
    showToast('Marked Present ✅')
  }

  const handleMarkAbsent = (studentId) => {
    const updated = currentAttendees.map((s) => (s.id === studentId ? { ...s, present: false } : s))
    saveAttendance({ ...attendanceSheets, [activeEvent.id]: updated })
    showToast('Marked Absent ❌')
  }

  const handleRoleChange = (studentId, newRole) => {
    const updated = currentAttendees.map((s) => (s.id === studentId ? { ...s, role: newRole } : s))
    saveAttendance({ ...attendanceSheets, [activeEvent.id]: updated })
  }

  const handleAddManualAttendee = (e) => {
    e.preventDefault()
    if (!newAttendee.name.trim() || !newAttendee.email.trim()) {
      alert('Please fill in student name and email.')
      return
    }

    const newObj = {
      id: `att-man-${Date.now()}`,
      ...newAttendee,
      present: false,
      certified: false
    }

    const updated = [newObj, ...currentAttendees]
    saveAttendance({ ...attendanceSheets, [activeEvent.id]: updated })
    setNewAttendee({ name: '', rollNumber: '', email: '', year: '1st Year', role: 'Participant' })
    setShowAddAttendeeModal(false)
    showToast(`Student ${newObj.name} added to attendance list!`)
  }

  const handleDeleteAttendee = (studentId, studentName) => {
    if (window.confirm(`Remove ${studentName} from attendance list?`)) {
      const updated = currentAttendees.filter((s) => s.id !== studentId)
      saveAttendance({ ...attendanceSheets, [activeEvent.id]: updated })
      showToast('Student removed from attendance sheet.')
    }
  }

  const handleOpenCertify = (student) => {
    if (!student.present) {
      handleMarkPresent(student.id)
      student = { ...student, present: true }
    }
    setCertModal({
      isOpen: true,
      mode: 'issue',
      student,
      eventData: activeEvent
    })
  }

  const handleConfirmCertify = ({ studentId, awardType, remarks, certifiedAt, certificateId }) => {
    const updated = currentAttendees.map((s) => {
      if (s.id === studentId) {
        return {
          ...s,
          present: true,
          certified: true,
          certificateTitle: awardType,
          remarks,
          certifiedAt,
          certificateId
        }
      }
      return s
    })
    saveAttendance({ ...attendanceSheets, [activeEvent.id]: updated })

    const targetStudent = currentAttendees.find((s) => s.id === studentId)

    // DISPATCH TO STUDENT PROFILE
    if (targetStudent?.email) {
      try {
        const allStudentCerts = JSON.parse(localStorage.getItem('hivex-student-certificates') || '{}')
        const existingList = allStudentCerts[targetStudent.email] || []
        const certRecord = {
          certificateId,
          awardType,
          remarks,
          eventTitle: activeEvent?.title || 'Campus Event',
          eventDate: activeEvent?.date || '',
          clubName: currentClub.name,
          role: targetStudent.role || 'Participant',
          issuedAt: certifiedAt
        }
        allStudentCerts[targetStudent.email] = [certRecord, ...existingList]
        localStorage.setItem('hivex-student-certificates', JSON.stringify(allStudentCerts))

        // PUSH LIVE NOTIFICATION TO STUDENT
        const notifications = JSON.parse(localStorage.getItem('hivex-notifications') || '[]')
        notifications.unshift({
          id: Date.now(),
          studentEmail: targetStudent.email,
          clubName: currentClub.name,
          title: '🎓 Official Fergusson College Certificate Issued!',
          desc: `Congratulations! You have received ${awardType} for "${activeEvent?.title}" from ${currentClub.name}. View it in your Profile Achievements.`,
          time: 'Just now',
          unread: true,
          type: 'certificate'
        })
        localStorage.setItem('hivex-notifications', JSON.stringify(notifications))
      } catch (err) {
        console.error('Certificate dispatch error:', err)
      }
    }

    const verifiedStudent = updated.find((s) => s.id === studentId)
    setCertModal({
      isOpen: true,
      mode: 'view',
      student: verifiedStudent,
      eventData: activeEvent
    })
    showToast(`🏅 Certificate verified & sent instantly to ${targetStudent?.name}'s profile!`)
  }

  const handleRevokeCertify = (studentId) => {
    const targetStudent = currentAttendees.find((s) => s.id === studentId)
    const updated = currentAttendees.map((s) =>
      s.id === studentId ? { ...s, certified: false, certificateId: null, certifiedAt: null } : s
    )
    saveAttendance({ ...attendanceSheets, [activeEvent.id]: updated })

    if (targetStudent?.email) {
      try {
        const allCerts = JSON.parse(localStorage.getItem('hivex-student-certificates') || '{}')
        const currentList = allCerts[targetStudent.email] || []
        allCerts[targetStudent.email] = currentList.filter((c) => c.eventTitle !== activeEvent?.title)
        localStorage.setItem('hivex-student-certificates', JSON.stringify(allCerts))
      } catch {}
    }
    showToast('Certificate revoked.')
  }

  // Filtered Attendees
  const filteredAttendees = currentAttendees.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(attSearch.toLowerCase()) ||
      (s.rollNumber && s.rollNumber.toLowerCase().includes(attSearch.toLowerCase())) ||
      s.email?.toLowerCase().includes(attSearch.toLowerCase()) ||
      (s.teamName && s.teamName.toLowerCase().includes(attSearch.toLowerCase()))

    const matchesRole = attRoleFilter === 'all' || s.role?.toLowerCase() === attRoleFilter.toLowerCase()

    const matchesStatus =
      attStatusFilter === 'all'
        ? true
        : attStatusFilter === 'present'
        ? s.present
        : attStatusFilter === 'absent'
        ? !s.present
        : attStatusFilter === 'certified'
        ? s.certified
        : true

    return matchesSearch && matchesRole && matchesStatus
  })

  const totalAttendeesCount = currentAttendees.length
  const totalPresentCount = currentAttendees.filter((s) => s.present).length
  const totalCertifiedCount = currentAttendees.filter((s) => s.certified).length

  return (
    <main className="club-admin-page">
      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 5000,
            background: 'var(--text-dark)',
            color: 'white',
            padding: '12px 20px',
            borderRadius: 'var(--radius-md)',
            fontWeight: '800',
            boxShadow: '4px 4px 0px rgba(0,0,0,0.3)',
            animation: 'popIn 0.2s ease'
          }}
        >
          {toastMessage}
        </div>
      )}

      {/* ── HEADER BANNER ── */}
      <section className="club-admin-header">
        <div>
          <span className="club-admin-label">🛡️ CLUB & SPORTS ADMINISTRATION PORTAL</span>
          <h1>
            {currentClub.icon} {currentClub.name} Portal
          </h1>
          <p>
            Publish multimedia posts with team/individual registration forms, review squad rosters, broadcast live campus sports scores & certify participants.
          </p>
        </div>

        {/* Club Switcher & Profile Badge */}
        <div className="club-admin-selector-wrap">
          <select
            className="club-picker-select"
            value={selectedClubId}
            onChange={(e) => handleClubChange(e.target.value)}
            title="Switch Club Management"
          >
            {(backendClubs.length > 0
              ? backendClubs.map((bc) => ({
                  id: bc.username || bc._id,
                  icon: bc.icon || '🎪',
                  name: bc.name
                }))
              : defaultClubs
            ).map((club) => (
              <option key={club.id} value={club.id}>
                {club.icon} {club.name}
              </option>
            ))}
          </select>

          <div
            className="club-admin-profile-badge"
            onClick={() => setActiveTab('profile')}
            title="Open Club Admin Profile & Permissions"
          >
            <div className="ca-avatar">🛡️</div>
            <div className="ca-info">
              <strong>{adminProfile.name}</strong>
              <span>{adminProfile.role}</span>
            </div>
          </div>
        </div>
      </section>

      {loggedUser?.role === 'club-admin' && currentBackendClub && !isAuthorizedForClub && (
        <div
          style={{
            background: '#fef3c7',
            border: '2px solid #d97706',
            borderRadius: 'var(--radius-md)',
            padding: '12px 18px',
            marginBottom: '16px',
            color: '#92400e',
            fontWeight: '700',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px'
          }}
        >
          <span>
            🔒 View-only preview: Your account is assigned to{' '}
            <strong>{assignedBackendClub?.name || 'another club'}</strong>. Backend permissions only allow managing your assigned club.
          </span>
          {assignedBackendClub?.username && (
            <button
              type="button"
              className="ca-action-btn verify"
              onClick={() => handleClubChange(assignedBackendClub.username)}
            >
              Go to My Assigned Club →
            </button>
          )}
        </div>
      )}

      {/* ── TOP STATS CARDS ── */}
      <section className="club-admin-stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <div className="ca-stat-card">
          <div className="ca-stat-icon purple">👥</div>
          <div className="ca-stat-info">
            <strong>
              {isAuthorizedForClub
                ? clubMembers.length
                : currentBackendClub?.memberCount ?? clubMembers.length}
            </strong>
            <span>Club Members</span>
            <small>
              {pendingJoinRequests.length > 0
                ? `${pendingJoinRequests.length} Join Request${pendingJoinRequests.length > 1 ? 's' : ''} Pending`
                : 'Active & Joined'}
            </small>
          </div>
        </div>

        <div className="ca-stat-card">
          <div className="ca-stat-icon">📋</div>
          <div className="ca-stat-info">
            <strong>{registrations.length}</strong>
            <span>Student Entries</span>
            <small>{registrations.filter((r) => r.status === 'pending').length} Pending Review</small>
          </div>
        </div>

        <div className="ca-stat-card">
          <div className="ca-stat-icon green">🎪</div>
          <div className="ca-stat-info">
            <strong>{eventsList.length}</strong>
            <span>Events & Matches</span>
            <small>Active Sessions</small>
          </div>
        </div>

        <div className="ca-stat-card">
          <div className="ca-stat-icon purple">📊</div>
          <div className="ca-stat-info">
            <strong>
              {totalPresentCount} / {totalAttendeesCount}
            </strong>
            <span>Attendance Present</span>
            <small>{activeEvent?.title ? activeEvent.title.slice(0, 18) + '…' : 'Active Event'}</small>
          </div>
        </div>

        <div className="ca-stat-card">
          <div className="ca-stat-icon gold">🔴</div>
          <div className="ca-stat-info">
            <strong>{liveScoreForm.isLive ? 'LIVE' : 'IDLE'}</strong>
            <span>Live Score Broadcast</span>
            <small>{liveScoreForm.team1} vs {liveScoreForm.team2}</small>
          </div>
        </div>
      </section>

      {/* ── TABS NAVIGATION BAR ── */}
      <nav className="ca-tabs-bar">
        <button
          className={`ca-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          📊 Overview & Feed
          {clubQueries.filter((q) => !q.reply && q.status === 'pending').length > 0 && (
            <span className="ca-tab-badge">
              {clubQueries.filter((q) => !q.reply && q.status === 'pending').length}
            </span>
          )}
        </button>

        <button
          className={`ca-tab-btn ${activeTab === 'media-studio' ? 'active' : ''}`}
          onClick={() => setActiveTab('media-studio')}
        >
          📝 Post & Registration Studio
        </button>

        <button
          className={`ca-tab-btn ${activeTab === 'registrations' ? 'active' : ''}`}
          onClick={() => setActiveTab('registrations')}
        >
          📋 Team & Student Registrations
          {registrations.filter((r) => r.status === 'pending').length > 0 && (
            <span className="ca-tab-badge">
              {registrations.filter((r) => r.status === 'pending').length}
            </span>
          )}
        </button>

        <button
          className={`ca-tab-btn ${activeTab === 'members' ? 'active' : ''}`}
          onClick={() => setActiveTab('members')}
        >
          👥 Club Members (
          {isAuthorizedForClub
            ? clubMembers.length
            : currentBackendClub?.memberCount ?? clubMembers.length}
          )
          {pendingJoinRequests.length > 0 && (
            <span className="ca-tab-badge">
              {pendingJoinRequests.length} Request{pendingJoinRequests.length > 1 ? 's' : ''}
            </span>
          )}
        </button>

        <button
          className={`ca-tab-btn ${activeTab === 'live-sports' ? 'active' : ''}`}
          onClick={() => setActiveTab('live-sports')}
        >
          🔴 Live Sports Score Controller
        </button>

        <button
          className={`ca-tab-btn ${activeTab === 'attendance' ? 'active' : ''}`}
          onClick={() => setActiveTab('attendance')}
        >
          🎖️ Attendance & Certificates
        </button>

        <button
          className={`ca-tab-btn ${activeTab === 'events-fests' ? 'active' : ''}`}
          onClick={() => setActiveTab('events-fests')}
        >
          🎪 Competitions & Events
        </button>

        <button
          className={`ca-tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          👤 Admin Profile
        </button>
      </nav>

      {/* ══════════════════════════════════════════
          TAB 1: OVERVIEW & FEED
      ══════════════════════════════════════════ */}
      {activeTab === 'overview' && (
        <section className="ca-section-card pop-in">
          {pendingJoinRequests.length > 0 && (
            <div
              style={{
                background: '#dcfce7',
                border: '2px solid #16a34a',
                borderRadius: 'var(--radius-md)',
                padding: '12px 16px',
                marginBottom: '16px',
                color: '#14532d',
                fontWeight: '700',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                flexWrap: 'wrap'
              }}
            >
              <span>
                📩 {pendingJoinRequests.length} student{pendingJoinRequests.length > 1 ? 's' : ''} requested to join {currentClub.name}!
              </span>
              <button
                type="button"
                className="ca-action-btn approve"
                onClick={() => setActiveTab('members')}
              >
                Review Join Requests →
              </button>
            </div>
          )}

          {clubQueries.filter((q) => !q.reply && q.status === 'pending').length > 0 && (
            <div
              style={{
                background: '#fef3c7',
                border: '2px solid #d97706',
                borderRadius: 'var(--radius-md)',
                padding: '12px 16px',
                marginBottom: '16px',
                color: '#92400e',
                fontWeight: '700',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                flexWrap: 'wrap'
              }}
            >
              <span>
                🔔 {clubQueries.filter((q) => !q.reply && q.status === 'pending').length} new student question(s) from Ask Club waiting for your reply!
              </span>
              <a
                href="#club-queries-section"
                style={{ color: '#92400e', textDecoration: 'underline', fontWeight: '800' }}
              >
                Reply Now ↓
              </a>
            </div>
          )}

          <div className="ca-section-header">
            <h2>📊 {currentClub.name} Published Announcements & Active Forms</h2>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="ca-primary-btn" onClick={() => setActiveTab('media-studio')}>
                + New Post with Registration
              </button>
              <button
                className="ca-action-btn present"
                style={{ fontSize: '13px', padding: '8px 14px' }}
                onClick={() => setActiveTab('live-sports')}
              >
                🔴 Update Live Sports Score
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gap: '14px' }}>
            {posts.map((post) => (
              <div key={post.id} className="admin-item-card">
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span className="badge-role participant" style={{ textTransform: 'uppercase' }}>
                      {post.type}
                    </span>
                    {post.actionText && (
                      <span className="badge-role winner" style={{ background: '#dbeafe', color: '#1e40af' }}>
                        🔘 Form: {post.actionText}
                      </span>
                    )}
                    {(post.isClosed || closedEvents.includes(post.title || post.content)) && (
                      <span className="badge-role" style={{ background: '#fee2e2', color: '#dc2626' }}>
                        🔒 Form Locked (Full)
                      </span>
                    )}
                  </div>

                  <h3 style={{ margin: '6px 0 3px 0' }}>{post.title || 'Campus Post'}</h3>
                  <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '13px' }}>
                    {post.content}
                  </p>

                  {post.imageUrl && (
                    <div style={{ marginTop: '8px' }}>
                      <img
                        src={post.imageUrl}
                        alt="Post media"
                        style={{ height: '80px', borderRadius: '6px', border: '1.5px solid var(--text-dark)' }}
                      />
                    </div>
                  )}

                  {post.videoUrl && (
                    <div style={{ marginTop: '8px' }}>
                      <span className="badge-role participant">🎬 Video Attached</span>
                    </div>
                  )}

                  <small style={{ color: 'var(--primary)', fontWeight: '700', marginTop: '6px', display: 'block' }}>
                    Published: {post.date} • {currentClub.name} {post.eventDate ? `• Date: ${post.eventDate}` : ''}
                  </small>
                </div>

                <div className="admin-actions">
                  <button
                    className="ca-action-btn verify"
                    onClick={() => handleTogglePostLock(post)}
                  >
                    {post.isClosed || closedEvents.includes(post.title || post.content)
                      ? '🔓 Open Form'
                      : '🔒 Mark Form Full'}
                  </button>
                  <button
                    className="ca-action-btn delete"
                    onClick={() => handleDeletePost(post)}
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {clubQueries.length > 0 && (
            <div id="club-queries-section" style={{ marginTop: '24px' }}>
              <h3 style={{ marginBottom: '12px' }}>💬 Student Questions & Club Queries ({clubQueries.length})</h3>
              <div style={{ display: 'grid', gap: '12px' }}>
                {clubQueries.map((q) => {
                  const isAnswered = q.status === 'answered' || q.status === 'replied' || !!q.reply
                  return (
                  <div key={q._id} className="admin-item-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>👤 {q.studentId?.name || 'Student'} ({q.studentId?.rollNumber || 'N/A'})</strong>
                      <span className={`badge-role ${isAnswered ? 'winner' : 'participant'}`}>
                        {isAnswered ? '✓ Replied' : '⏳ Pending'}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '13.5px' }}>
                      <strong>Question:</strong> {q.question}
                    </p>
                    {q.reply ? (
                      <p style={{ margin: 0, fontSize: '13px', color: '#047857', background: '#ecfdf5', padding: '8px 10px', borderRadius: '6px' }}>
                        <strong>Club Reply:</strong> {q.reply}
                      </p>
                    ) : (
                      <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                        <input
                          type="text"
                          placeholder="Write reply to student..."
                          value={replyDrafts[q._id] || ''}
                          onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [q._id]: e.target.value }))}
                          style={{ flex: 1, padding: '8px 10px', borderRadius: '6px', border: '1.5px solid var(--text-dark)' }}
                        />
                        <button
                          type="button"
                          className="ca-primary-btn"
                          onClick={() => handleReplyQuery(q._id)}
                        >
                          Reply
                        </button>
                      </div>
                    )}
                  </div>
                  )
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ══════════════════════════════════════════
          TAB 2: POST & REGISTRATION STUDIO
      ══════════════════════════════════════════ */}
      {activeTab === 'media-studio' && (
        <section className="ca-section-card pop-in">
          <div className="ca-section-header">
            <h2>📝 Post & Registration Form Studio</h2>
            <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
              Create announcements and attach Single, Team, or Fest Ticket registration forms for students.
            </span>
          </div>

          <form onSubmit={handlePublishPost} className="ca-media-form">
            <div className="ca-form-row">
              <div className="ca-form-group">
                <label>Post / Event Title *</label>
                <input
                  placeholder="e.g. Annual Inter-College Volleyball Tournament 🏐"
                  value={mediaPostForm.title}
                  onChange={(e) => setMediaPostForm({ ...mediaPostForm, title: e.target.value })}
                />
              </div>

              <div className="ca-form-group">
                <label>Post Category</label>
                <select
                  value={mediaPostForm.type}
                  onChange={(e) => {
                    const nextType = e.target.value
                    setMediaPostForm((prev) => ({
                      ...prev,
                      type: nextType,
                      registrationType:
                        nextType === 'volunteer'
                          ? 'volunteer'
                          : nextType === 'general' || nextType === 'announcement'
                          ? 'none'
                          : prev.registrationType === 'none' || prev.registrationType === 'volunteer'
                          ? 'single'
                          : prev.registrationType
                    }))
                  }}
                >
                  <option value="general">💬 Simple Post</option>
                  <option value="announcement">📢 Announcement</option>
                  <option value="volunteer">🤝 Volunteer Registration Post</option>
                  <option value="event">📅 Event / Competition</option>
                  <option value="registration">📝 Registration Open</option>
                </select>
              </div>
            </div>

            {/* REGISTRATION TYPE SELECTOR */}
            <div
              style={{
                background: '#fef3c7',
                border: '2px solid #d97706',
                borderRadius: 'var(--radius-md)',
                padding: '14px 16px',
                marginBottom: '16px'
              }}
            >
              <h4 style={{ margin: '0 0 8px 0', color: '#92400e', fontSize: '14px' }}>
                🔘 Select Registration / Participation Option for Students:
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px' }}>
                  <input
                    type="radio"
                    name="regType"
                    value="team"
                    checked={mediaPostForm.registrationType === 'team'}
                    onChange={(e) => setMediaPostForm({ ...mediaPostForm, registrationType: e.target.value })}
                  />
                  <span>👥 <strong>Group Sport / Team</strong> ("Register Team Now")</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px' }}>
                  <input
                    type="radio"
                    name="regType"
                    value="single"
                    checked={mediaPostForm.registrationType === 'single'}
                    onChange={(e) => setMediaPostForm({ ...mediaPostForm, registrationType: e.target.value })}
                  />
                  <span>👤 <strong>Single Player / Individual</strong> ("Register Now")</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px' }}>
                  <input
                    type="radio"
                    name="regType"
                    value="ticket"
                    checked={mediaPostForm.registrationType === 'ticket'}
                    onChange={(e) => setMediaPostForm({ ...mediaPostForm, registrationType: e.target.value })}
                  />
                  <span>🎟️ <strong>Fest / Ticket Pass</strong> ("Buy Ticket")</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px' }}>
                  <input
                    type="radio"
                    name="regType"
                    value="volunteer"
                    checked={mediaPostForm.registrationType === 'volunteer'}
                    onChange={(e) => setMediaPostForm({ ...mediaPostForm, registrationType: e.target.value })}
                  />
                  <span>🤝 <strong>Volunteer Call</strong> ("Register as Volunteer")</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px' }}>
                  <input
                    type="radio"
                    name="regType"
                    value="none"
                    checked={mediaPostForm.registrationType === 'none'}
                    onChange={(e) => setMediaPostForm({ ...mediaPostForm, registrationType: e.target.value })}
                  />
                  <span>📢 <strong>None</strong> (Info / Notice Only)</span>
                </label>
              </div>
            </div>

            <div className="ca-form-group">
              <label>Post Description & Guidelines *</label>
              <textarea
                rows={4}
                placeholder="Describe event rules, team requirements, match format, and guidelines for students..."
                value={mediaPostForm.content}
                onChange={(e) => setMediaPostForm({ ...mediaPostForm, content: e.target.value })}
              />
            </div>

            {/* Event Specific Meta */}
            <div className="ca-form-row">
              <div className="ca-form-group">
                <label>Event Date & Time</label>
                <input
                  placeholder="e.g. OCT 18, 2026 • 04:00 PM"
                  value={mediaPostForm.eventDate}
                  onChange={(e) => setMediaPostForm({ ...mediaPostForm, eventDate: e.target.value })}
                />
              </div>

              <div className="ca-form-group">
                <label>Event Venue / Ground</label>
                <input
                  placeholder="e.g. Fergusson Main Gymkhana Ground"
                  value={mediaPostForm.eventLocation}
                  onChange={(e) => setMediaPostForm({ ...mediaPostForm, eventLocation: e.target.value })}
                />
              </div>
            </div>

            {/* Media Uploads */}
            <div className="ca-form-row">
              <div className="ca-form-group">
                <label>📸 Attach Image Banner (Upload file or paste URL)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageFilePick}
                  style={{ background: 'var(--surface)', marginBottom: '8px' }}
                />
                <input
                  placeholder="Or paste image URL: https://example.com/banner.jpg"
                  value={mediaPostForm.imageUrl?.startsWith('data:') ? '' : mediaPostForm.imageUrl}
                  onChange={(e) => {
                    setImagePreview(e.target.value)
                    setMediaPostForm({ ...mediaPostForm, imageUrl: e.target.value })
                  }}
                />
                {imagePreview && (
                  <div className="media-upload-preview-card" style={{ marginTop: '10px' }}>
                    <img src={imagePreview} alt="Preview" className="media-preview-img" />
                    <button
                      type="button"
                      className="ca-action-btn delete"
                      onClick={() => {
                        setImagePreview('')
                        setMediaPostForm((prev) => ({ ...prev, imageUrl: '' }))
                      }}
                    >
                      Remove Photo ✕
                    </button>
                  </div>
                )}
              </div>

              <div className="ca-form-group">
                <label>🎬 Attach Video (Upload file or paste link)</label>
                <input
                  type="file"
                  accept="video/*"
                  onChange={handleVideoFilePick}
                  style={{ background: 'var(--surface)', marginBottom: '8px' }}
                />
                <input
                  placeholder="Or paste video link: https://www.youtube.com/watch?v=..."
                  value={videoPreview ? '' : mediaPostForm.videoUrl}
                  onChange={(e) => {
                    setVideoPreview('')
                    setMediaPostForm({ ...mediaPostForm, videoUrl: e.target.value })
                  }}
                />
                {videoPreview && (
                  <div className="media-upload-preview-card" style={{ marginTop: '10px' }}>
                    <video
                      src={videoPreview}
                      controls
                      style={{ width: '100%', maxHeight: '180px', borderRadius: '6px', background: 'black' }}
                    />
                    <button
                      type="button"
                      className="ca-action-btn delete"
                      onClick={() => {
                        setVideoPreview('')
                        setMediaPostForm((prev) => ({ ...prev, videoUrl: '' }))
                      }}
                    >
                      Remove Video ✕
                    </button>
                  </div>
                )}
              </div>
            </div>

            <button type="submit" className="ca-primary-btn" style={{ padding: '12px 24px', fontSize: '14px' }}>
              🚀 Publish Post to {currentClub.name}
            </button>
          </form>
        </section>
      )}

      {/* ══════════════════════════════════════════
          TAB 3: STUDENT & TEAM REGISTRATIONS WITH SQUAD LISTS
      ══════════════════════════════════════════ */}
      {activeTab === 'registrations' && (
        <section className="ca-section-card pop-in">
          <div className="ca-section-header">
            <div>
              <h2>📋 Student & Team Registrations ({registrations.length})</h2>
              <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                Review team squads, single entries, and fest tickets. Approving adds all players to the active attendance sheet!
              </span>
            </div>
          </div>

          {/* EVENT REGISTRATION LOCK CONTROLS */}
          <div
            style={{
              background: '#f8fafc',
              border: '2px solid var(--text-dark)',
              borderRadius: 'var(--radius-md)',
              padding: '14px 18px',
              marginBottom: '18px'
            }}
          >
            <h4 style={{ margin: '0 0 8px 0', fontSize: '14px' }}>
              🔒 Event Capacity & Form Closure Controls:
            </h4>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {eventsList.map((ev) => {
                const isLocked = closedEvents.includes(ev.title)
                return (
                  <div
                    key={ev.id}
                    style={{
                      background: 'var(--surface)',
                      border: '1.5px solid var(--text-dark)',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px'
                    }}
                  >
                    <div>
                      <strong>{ev.title}</strong>
                      <small style={{ display: 'block', color: 'var(--text-muted)' }}>
                        Status: <span style={{ color: isLocked ? '#dc2626' : '#16a34a', fontWeight: '800' }}>{isLocked ? 'Closed (Full)' : 'Open'}</span>
                      </small>
                    </div>
                    <button
                      type="button"
                      className="ca-action-btn"
                      style={{
                        background: isLocked ? '#dcfce7' : '#fee2e2',
                        color: isLocked ? '#166534' : '#991b1b',
                        border: '1.5px solid currentColor'
                      }}
                      onClick={() => handleToggleEventLock(ev.title)}
                    >
                      {isLocked ? '🔓 Open Form' : '🔒 Close (Mark Full)'}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>

          {/* REGISTRATIONS LIST */}
          <div style={{ display: 'grid', gap: '16px' }}>
            {registrations.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px', background: 'var(--bg-main)', border: '2px dashed var(--text-dark)', borderRadius: 'var(--radius-md)' }}>
                <p style={{ margin: 0, fontWeight: '700' }}>No registrations received yet for {currentClub.name}.</p>
              </div>
            ) : (
              registrations.map((reg) => (
                <div key={reg.id} className="admin-item-card" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                    <div className="admin-item-user">
                      <div className="admin-user-avatar">{reg.name.charAt(0)}</div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <h4 style={{ margin: 0, fontSize: '16px' }}>{reg.name}</h4>
                          <span
                            className="badge-role"
                            style={{
                              background:
                                reg.registrationType === 'team'
                                  ? '#dbeafe'
                                  : reg.registrationType === 'ticket'
                                  ? '#fef3c7'
                                  : reg.registrationType === 'volunteer'
                                  ? '#fce7f3'
                                  : '#dcfce7',
                              color:
                                reg.registrationType === 'team'
                                  ? '#1e40af'
                                  : reg.registrationType === 'ticket'
                                  ? '#92400e'
                                  : reg.registrationType === 'volunteer'
                                  ? '#be185d'
                                  : '#166534'
                            }}
                          >
                            {reg.registrationType === 'team'
                              ? '🏆 Team Registration'
                              : reg.registrationType === 'ticket'
                              ? '🎟️ Fest Ticket'
                              : reg.registrationType === 'volunteer'
                              ? '🤝 Volunteer'
                              : '👤 Individual'}
                          </span>
                        </div>
                        <p style={{ margin: '3px 0', fontSize: '12.5px', color: 'var(--text-muted)' }}>
                          Roll No: <strong>{reg.rollNumber}</strong> • {reg.className || reg.year} • 📞 {reg.phone || 'N/A'} • ✉️ {reg.email}
                        </p>
                        <small style={{ color: 'var(--primary)', fontWeight: '800' }}>
                          Registered for: {reg.eventName}
                        </small>
                      </div>
                    </div>

                    <div className="admin-actions">
                      {reg.status === 'pending' ? (
                        <>
                          <button
                            className="ca-action-btn approve"
                            onClick={() => handleUpdateRegistrationStatus(reg.id, 'approved')}
                          >
                            ✓ Approve & Sync Attendance
                          </button>
                          <button
                            className="ca-action-btn reject"
                            onClick={() => handleUpdateRegistrationStatus(reg.id, 'rejected')}
                          >
                            ✕ Reject
                          </button>
                        </>
                      ) : (
                        <span className="badge-role winner">
                          Status: {reg.status.toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* IF TEAM REGISTRATION: DISPLAY TEAM ROSTER & CLASS DETAILS */}
                  {reg.registrationType === 'team' && (
                    <div
                      style={{
                        marginTop: '12px',
                        background: '#f8fafc',
                        border: '1.5px solid #cbd5e1',
                        borderRadius: '8px',
                        padding: '10px 14px'
                      }}
                    >
                      <h5 style={{ margin: '0 0 6px 0', fontSize: '13px', color: '#1e293b' }}>
                        🏆 Official Team Name: <strong>{reg.teamName || 'Squad'}</strong> ({reg.teamMembers ? reg.teamMembers.length + 1 : 1} Players)
                      </h5>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px' }}>
                        <div style={{ background: '#e0e7ff', padding: '6px 10px', borderRadius: '6px', fontSize: '12px', border: '1px solid #c7d2fe' }}>
                          👑 <strong>{reg.name}</strong> (Captain)
                          <div style={{ fontSize: '11px', color: '#4338ca' }}>Roll: {reg.rollNumber} • {reg.className}</div>
                        </div>
                        {reg.teamMembers?.map((tm, idx) => (
                          <div key={idx} style={{ background: '#ffffff', padding: '6px 10px', borderRadius: '6px', fontSize: '12px', border: '1px solid #e2e8f0' }}>
                            👤 <strong>{tm.name}</strong> ({tm.role || `Player ${idx + 2}`})
                            <div style={{ fontSize: '11px', color: '#64748b' }}>Roll: {tm.rollNumber} • {tm.className}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* IF TICKET BOOKING: DISPLAY PAYMENT DETAILS */}
                  {reg.registrationType === 'ticket' && (
                    <div
                      style={{
                        marginTop: '10px',
                        background: '#fef9c3',
                        border: '1.5px solid #ca8a04',
                        borderRadius: '8px',
                        padding: '10px 14px',
                        fontSize: '12.5px',
                        color: '#713f12'
                      }}
                    >
                      🎟️ <strong>Booking Details:</strong> {reg.ticketCount || 1}x {reg.passCategory || 'Standard Pass'} • <strong>Payment Mode:</strong> In-Person Payment at Gymkhana Desk / SAC Room 102.
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* ══════════════════════════════════════════
          TAB: CLUB MEMBERS & JOIN REQUESTS
      ══════════════════════════════════════════ */}
      {activeTab === 'members' && (
        <section className="ca-section-card pop-in">
          <div className="ca-section-header">
            <div>
              <h2>
                👥 {currentClub.name} Enrolled Members (
                {isAuthorizedForClub
                  ? clubMembers.length
                  : currentBackendClub?.memberCount ?? clubMembers.length}
                )
              </h2>
              <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                Review student requests to join {currentClub.name}. Accepted students appear automatically in Enrolled Members.
              </span>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button className="ca-primary-btn" onClick={() => setShowAddMemberModal(true)}>
                ➕ Add New Member
              </button>
              <button
                className="ca-action-btn"
                style={{
                  background: '#e0e7ff',
                  color: '#3730a3',
                  border: '2px solid var(--text-dark)',
                  fontWeight: '800',
                  padding: '9px 14px',
                  borderRadius: 'var(--radius-md)'
                }}
                onClick={handleExportMembersList}
              >
                📋 Export Roster
              </button>
            </div>
          </div>

          {/* PENDING CLUB JOIN REQUESTS */}
          {isAuthorizedForClub && (
            <div
              style={{
                background: '#f8fafc',
                border: '2px solid var(--text-dark)',
                borderRadius: 'var(--radius-md)',
                padding: '16px 18px',
                marginBottom: '20px'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap',
                  marginBottom: '12px'
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: '15.5px', color: 'var(--text-dark)' }}>
                    📩 Pending Join Requests ({pendingJoinRequests.length})
                  </h3>
                  <small style={{ color: 'var(--text-muted)' }}>
                    Accepting sends an acceptance notification to the student and adds their name below under Members.
                  </small>
                </div>
              </div>

              {pendingJoinRequests.length === 0 ? (
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', fontWeight: '600' }}>
                  No pending join requests for {currentClub.name} right now.
                </p>
              ) : (
                <div style={{ display: 'grid', gap: '10px' }}>
                  {pendingJoinRequests.map((reqItem) => {
                    const student = reqItem.studentId || {}
                    const isBusy = processingRequestId === reqItem._id
                    return (
                      <div
                        key={reqItem._id}
                        className="admin-item-card"
                        style={{
                          background: 'var(--surface)',
                          border: '2px solid var(--text-dark)',
                          borderRadius: 'var(--radius-md)',
                          padding: '12px 16px'
                        }}
                      >
                        <div className="admin-item-user">
                          <div className="admin-user-avatar">
                            {(student.name || 'S').charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <h4 style={{ margin: 0, fontSize: '15px' }}>{student.name || 'Student'}</h4>
                              <span className="badge-role participant">⏳ Pending Approval</span>
                            </div>
                            <p style={{ margin: '3px 0 0 0', fontSize: '12.5px', color: 'var(--text-muted)' }}>
                              Roll No: <strong>{student.rollNumber || 'N/A'}</strong> • {formatMemberClass(student)} • ✉️ {student.email || 'N/A'}
                            </p>
                            {reqItem.message && (
                              <p style={{ margin: '4px 0 0 0', fontSize: '12.5px', color: 'var(--text-dark)' }}>
                                💬 Note: {reqItem.message}
                              </p>
                            )}
                            <small style={{ color: 'var(--primary)', fontWeight: '700', fontSize: '11.5px' }}>
                              Requested:{' '}
                              {reqItem.createdAt
                                ? new Date(reqItem.createdAt).toLocaleString([], {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })
                                : 'Recently'}
                            </small>
                          </div>
                        </div>

                        <div className="admin-actions">
                          <button
                            type="button"
                            className="ca-action-btn approve"
                            disabled={isBusy}
                            onClick={() => handleRespondJoinRequest(reqItem, 'accepted')}
                          >
                            {isBusy ? 'Processing...' : '✓ Accept'}
                          </button>
                          <button
                            type="button"
                            className="ca-action-btn reject"
                            disabled={isBusy}
                            onClick={() => handleRespondJoinRequest(reqItem, 'rejected')}
                          >
                            ✕ Reject
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {reviewedJoinRequests.length > 0 && (
                <details style={{ marginTop: '12px' }}>
                  <summary style={{ cursor: 'pointer', fontSize: '12.5px', fontWeight: '700', color: 'var(--text-muted)' }}>
                    Recent Join Request Decisions ({reviewedJoinRequests.length})
                  </summary>
                  <div style={{ display: 'grid', gap: '8px', marginTop: '8px' }}>
                    {reviewedJoinRequests.slice(0, 10).map((reqItem) => {
                      const student = reqItem.studentId || {}
                      const isAccepted = reqItem.status === 'accepted'
                      return (
                        <div
                          key={reqItem._id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '10px',
                            padding: '8px 12px',
                            background: 'var(--surface)',
                            border: '1.5px solid #cbd5e1',
                            borderRadius: '8px',
                            fontSize: '12.5px'
                          }}
                        >
                          <span>
                            <strong>{student.name || 'Student'}</strong> ({student.rollNumber || 'N/A'})
                          </span>
                          <span
                            className="badge-role"
                            style={{
                              background: isAccepted ? '#dcfce7' : '#fee2e2',
                              color: isAccepted ? '#166534' : '#991b1b'
                            }}
                          >
                            {isAccepted ? '✓ Accepted' : '✕ Rejected'}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </details>
              )}
            </div>
          )}

          {/* SEARCH & FILTER BAR */}
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '18px' }}>
            <input
              placeholder="🔍 Search members by name, roll number, class, or email..."
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              style={{
                flex: 1,
                padding: '10px 14px',
                border: '2px solid var(--text-dark)',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-main)',
                fontSize: '13.5px',
                fontWeight: '600'
              }}
            />
            {memberSearch && (
              <button
                className="ca-action-btn delete"
                onClick={() => setMemberSearch('')}
                style={{ padding: '8px 14px' }}
              >
                Clear ✕
              </button>
            )}
          </div>

          {/* MEMBERS ROSTER CARDS */}
          <div style={{ display: 'grid', gap: '12px' }}>
            {!isAuthorizedForClub && currentBackendClub ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '32px 20px',
                  background: 'var(--bg-main)',
                  border: '2px dashed var(--text-dark)',
                  borderRadius: 'var(--radius-md)'
                }}
              >
                <span style={{ fontSize: '28px', display: 'block', marginBottom: '8px' }}>🔒</span>
                <p style={{ margin: '0 0 6px 0', fontWeight: '800', color: 'var(--text-dark)' }}>
                  Member details are restricted to {currentClub.name}&apos;s assigned admin.
                </p>
                <small style={{ color: 'var(--text-muted)' }}>
                  Switch to your assigned club to review join requests and manage enrolled members.
                </small>
              </div>
            ) : filteredMembers.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '36px 20px',
                  background: 'var(--bg-main)',
                  border: '2px dashed var(--text-dark)',
                  borderRadius: 'var(--radius-md)'
                }}
              >
                <span style={{ fontSize: '32px', display: 'block', marginBottom: '8px' }}>👥</span>
                <p style={{ margin: '0 0 8px 0', fontWeight: '800', color: 'var(--text-dark)' }}>
                  {memberSearch ? `No members matching "${memberSearch}"` : `No members joined ${currentClub.name} yet.`}
                </p>
                <small style={{ color: 'var(--text-muted)' }}>
                  Students whose join requests you accept will automatically appear here under Members.
                </small>
              </div>
            ) : (
              filteredMembers.map((member, idx) => (
                <div
                  key={member.id || idx}
                  className="admin-item-card"
                  style={{
                    background: 'var(--surface)',
                    border: '2px solid var(--text-dark)',
                    borderRadius: 'var(--radius-md)',
                    padding: '14px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '14px'
                  }}
                >
                  <div className="admin-item-user" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div
                      className="admin-user-avatar"
                      style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: '900',
                        fontSize: '16px',
                        border: '2px solid var(--text-dark)',
                        boxShadow: '1.5px 1.5px 0px var(--text-dark)'
                      }}
                    >
                      {member.name?.charAt(0) || 'S'}
                    </div>

                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <h4 style={{ margin: 0, fontSize: '15.5px', color: 'var(--text-dark)' }}>{member.name}</h4>
                        <span
                          className="badge-role"
                          style={{
                            background: member.role?.toLowerCase().includes('lead') || member.role?.toLowerCase().includes('coordinator') ? '#fef3c7' : '#e0e7ff',
                            color: member.role?.toLowerCase().includes('lead') || member.role?.toLowerCase().includes('coordinator') ? '#92400e' : '#3730a3',
                            fontSize: '11px',
                            fontWeight: '800'
                          }}
                        >
                          {member.role || 'Active Member'}
                        </span>
                        <span
                          style={{
                            background: '#dcfce7',
                            color: '#166534',
                            border: '1px solid #16a34a',
                            fontSize: '10.5px',
                            fontWeight: '800',
                            padding: '1px 6px',
                            borderRadius: '4px'
                          }}
                        >
                          ✓ Verified
                        </span>
                      </div>

                      <p style={{ margin: '3px 0 0 0', fontSize: '12.5px', color: 'var(--text-muted)' }}>
                        Roll No: <strong style={{ color: 'var(--text-dark)' }}>{member.rollNumber || 'N/A'}</strong> • {member.className || 'Student'} • ✉️ {member.email}
                      </p>

                      <small style={{ color: 'var(--primary)', fontWeight: '700', fontSize: '11.5px', marginTop: '3px', display: 'block' }}>
                        Joined: {member.joinedAt ? new Date(member.joinedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recently'}
                      </small>
                    </div>
                  </div>

                  <div className="admin-actions" style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="ca-action-btn delete"
                      style={{ fontSize: '12px', padding: '6px 12px' }}
                      title="Remove member from club roster"
                      onClick={() => handleRemoveMember(member)}
                    >
                      🗑️ Remove Member
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* ADD MEMBER MODAL */}
          {showAddMemberModal && (
            <div className="cert-modal-overlay fade-in" onClick={() => setShowAddMemberModal(false)}>
              <div className="cert-modal-container pop-in" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '520px' }}>
                <div className="cert-modal-header">
                  <h3>➕ Add Student to {currentClub.name}</h3>
                  <button className="cert-modal-close-btn" onClick={() => setShowAddMemberModal(false)}>✕</button>
                </div>
                <div className="cert-modal-body">
                  <form onSubmit={handleAddManualMember} className="ca-media-form">
                    <div className="ca-form-group">
                      <label>Student Full Name *</label>
                      <input
                        placeholder="e.g. Yash Patil"
                        value={newMemberForm.name}
                        onChange={(e) => setNewMemberForm({ ...newMemberForm, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="ca-form-row">
                      <div className="ca-form-group">
                        <label>Roll Number / ID</label>
                        <input
                          placeholder="e.g. FC2024CS089"
                          value={newMemberForm.rollNumber}
                          onChange={(e) => setNewMemberForm({ ...newMemberForm, rollNumber: e.target.value })}
                        />
                      </div>
                      <div className="ca-form-group">
                        <label>Class / Department</label>
                        <input
                          placeholder="e.g. TY B.Sc CS Div B"
                          value={newMemberForm.className}
                          onChange={(e) => setNewMemberForm({ ...newMemberForm, className: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="ca-form-row">
                      <div className="ca-form-group">
                        <label>Email Address *</label>
                        <input
                          type="email"
                          placeholder="yash.p@student.edu"
                          value={newMemberForm.email}
                          onChange={(e) => setNewMemberForm({ ...newMemberForm, email: e.target.value })}
                          required
                        />
                      </div>
                      <div className="ca-form-group">
                        <label>Club Role</label>
                        <select
                          value={newMemberForm.role}
                          onChange={(e) => setNewMemberForm({ ...newMemberForm, role: e.target.value })}
                        >
                          <option value="Active Member">Active Member</option>
                          <option value="Club Coordinator">Club Coordinator</option>
                          <option value="Media & Social Lead">Media & Social Lead</option>
                          <option value="Event Manager">Event Manager</option>
                          <option value="Logistics Lead">Logistics Lead</option>
                        </select>
                      </div>
                    </div>
                    <button type="submit" className="ca-primary-btn" style={{ marginTop: '10px' }}>
                      ✓ Add Member to Roster
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ══════════════════════════════════════════
          TAB 4: LIVE SPORTS SCORE CONTROLLER (SPORTS ADMIN)
      ══════════════════════════════════════════ */}
      {activeTab === 'live-sports' && (
        <section className="ca-section-card pop-in">
          <div className="ca-section-header">
            <div>
              <h2>🔴 Live Campus Sports Score Broadcaster</h2>
              <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                Update live scores, match period, and sport animations for the student feed widget in real-time.
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={liveScoreForm.isLive}
                  onChange={(e) => setLiveScoreForm({ ...liveScoreForm, isLive: e.target.checked })}
                  style={{ width: '18px', height: '18px' }}
                />
                <span>Broadcast Live on Feed 🔴</span>
              </label>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px' }}>
            {/* Score Controller Form */}
            <form onSubmit={handleBroadcastLiveScore} className="ca-media-form">
              <div className="ca-form-row">
                <div className="ca-form-group">
                  <label>Select Active Sport</label>
                  <select
                    value={liveScoreForm.sport}
                    onChange={(e) => setLiveScoreForm({ ...liveScoreForm, sport: e.target.value })}
                  >
                    <option value="football">⚽ Football</option>
                    <option value="basketball">🏀 Basketball</option>
                    <option value="volleyball">🏐 Volleyball</option>
                    <option value="cricket">🏏 Cricket</option>
                    <option value="badminton">🏸 Badminton</option>
                  </select>
                </div>

                <div className="ca-form-group">
                  <label>Tournament / Fest Name</label>
                  <input
                    placeholder="e.g. Fergusson Inter-Collegiate Cup 2026"
                    value={liveScoreForm.tournament}
                    onChange={(e) => setLiveScoreForm({ ...liveScoreForm, tournament: e.target.value })}
                  />
                </div>
              </div>

              <div className="ca-form-row">
                <div className="ca-form-group">
                  <label>Match Stage / Title</label>
                  <input
                    placeholder="e.g. Men’s Football Semi-Final"
                    value={liveScoreForm.matchTitle}
                    onChange={(e) => setLiveScoreForm({ ...liveScoreForm, matchTitle: e.target.value })}
                  />
                </div>

                <div className="ca-form-group">
                  <label>Match Period / Clock</label>
                  <input
                    placeholder="e.g. 2nd Half • 78’ or Q4 • 03:20"
                    value={liveScoreForm.status}
                    onChange={(e) => setLiveScoreForm({ ...liveScoreForm, status: e.target.value })}
                  />
                </div>
              </div>

              {/* LIVE SCOREBOARD CONTROLLER CARDS */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%)',
                  padding: '16px',
                  borderRadius: 'var(--radius-md)',
                  border: '2px solid var(--text-dark)',
                  color: 'white',
                  marginBottom: '16px'
                }}
              >
                <h4 style={{ margin: '0 0 12px 0', fontSize: '13.5px', color: '#fbbf24' }}>
                  ⚡ Real-Time Score Board:
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '14px', alignItems: 'center' }}>
                  {/* TEAM 1 */}
                  <div style={{ background: 'rgba(255,255,255,0.06)', padding: '12px', borderRadius: '8px', textAlign: 'center' }}>
                    <input
                      style={{ width: '100%', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'white', textAlign: 'center', fontWeight: '800', marginBottom: '8px' }}
                      value={liveScoreForm.team1}
                      onChange={(e) => setLiveScoreForm({ ...liveScoreForm, team1: e.target.value })}
                      placeholder="Team 1 Name"
                    />
                    <div style={{ fontSize: '36px', fontWeight: '900', color: '#fbbf24', fontFamily: 'monospace' }}>
                      {liveScoreForm.score1 ?? 0}
                    </div>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', marginTop: '8px' }}>
                      <button
                        type="button"
                        style={{ padding: '4px 10px', fontWeight: '900', background: '#10b981', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                        onClick={() => handleScoreChange(1, 1)}
                      >
                        +1
                      </button>
                      <button
                        type="button"
                        style={{ padding: '4px 10px', fontWeight: '900', background: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                        onClick={() => handleScoreChange(1, -1)}
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        style={{ padding: '4px 8px', fontSize: '11px', background: '#64748b', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                        onClick={() => setLiveScoreForm({ ...liveScoreForm, score1: 0 })}
                      >
                        Reset
                      </button>
                    </div>
                  </div>

                  <div style={{ fontWeight: '900', color: '#94a3b8', fontSize: '18px' }}>VS</div>

                  {/* TEAM 2 */}
                  <div style={{ background: 'rgba(255,255,255,0.06)', padding: '12px', borderRadius: '8px', textAlign: 'center' }}>
                    <input
                      style={{ width: '100%', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'white', textAlign: 'center', fontWeight: '800', marginBottom: '8px' }}
                      value={liveScoreForm.team2}
                      onChange={(e) => setLiveScoreForm({ ...liveScoreForm, team2: e.target.value })}
                      placeholder="Team 2 Name"
                    />
                    <div style={{ fontSize: '36px', fontWeight: '900', color: '#fbbf24', fontFamily: 'monospace' }}>
                      {liveScoreForm.score2 ?? 0}
                    </div>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', marginTop: '8px' }}>
                      <button
                        type="button"
                        style={{ padding: '4px 10px', fontWeight: '900', background: '#10b981', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                        onClick={() => handleScoreChange(2, 1)}
                      >
                        +1
                      </button>
                      <button
                        type="button"
                        style={{ padding: '4px 10px', fontWeight: '900', background: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                        onClick={() => handleScoreChange(2, -1)}
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        style={{ padding: '4px 8px', fontSize: '11px', background: '#64748b', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                        onClick={() => setLiveScoreForm({ ...liveScoreForm, score2: 0 })}
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="ca-form-group">
                <label>Venue / Ground</label>
                <input
                  placeholder="e.g. Main Gymkhana Sports Ground"
                  value={liveScoreForm.venue}
                  onChange={(e) => setLiveScoreForm({ ...liveScoreForm, venue: e.target.value })}
                />
              </div>

              <button type="submit" className="ca-primary-btn" style={{ padding: '12px 24px', fontSize: '14px' }}>
                ⚡ Push Live Score to Student Feed
              </button>
            </form>

            {/* LIVE PREVIEW BOX */}
            <div>
              <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: 'var(--text-muted)' }}>
                📱 Live Student Feed Preview:
              </h4>
              <LiveScoreWidget />
            </div>
          </div>
        </section>
      )}

      {/* ══════════════════════════════════════════
          TAB 5: ATTENDANCE & CERTIFICATES
      ══════════════════════════════════════════ */}
      {activeTab === 'attendance' && (
        <section className="ca-section-card pop-in">
          <div className="ca-section-header">
            <h2>🎖️ Event Attendance & Official Certificate Verification</h2>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="ca-primary-btn" onClick={() => setShowAddAttendeeModal(true)}>
                ➕ Add Student / Volunteer
              </button>
            </div>
          </div>

          {/* EVENT SELECTOR ROW */}
          <div style={{ background: 'var(--bg-main)', border: '2px solid var(--text-dark)', padding: '14px 18px', borderRadius: 'var(--radius-md)', marginBottom: '18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '280px' }}>
              <label style={{ fontSize: '12px', fontWeight: '800', textTransform: 'uppercase', color: 'var(--primary)' }}>
                Active Event Sheet:
              </label>
              <select
                style={{ flex: 1, padding: '8px 12px', border: '2px solid var(--text-dark)', borderRadius: '6px', fontWeight: '800', background: 'var(--surface)' }}
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
              >
                {eventsList.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    🎪 {ev.title} ({ev.date})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-dark)' }}>
              Location: <strong>{activeEvent?.location}</strong>
            </div>
          </div>

          {/* SEARCH & FILTER BAR */}
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '16px' }}>
            <input
              placeholder="🔍 Search student by name, roll no, squad..."
              value={attSearch}
              onChange={(e) => setAttSearch(e.target.value)}
              style={{ flex: 1, minWidth: '200px', padding: '8px 12px', border: '2px solid var(--text-dark)', borderRadius: '6px', background: 'var(--bg-main)' }}
            />

            <select
              value={attRoleFilter}
              onChange={(e) => setAttRoleFilter(e.target.value)}
              style={{ padding: '8px 12px', border: '2px solid var(--text-dark)', borderRadius: '6px', fontWeight: '700', background: 'var(--bg-main)' }}
            >
              <option value="all">All Roles</option>
              <option value="participant">Participant</option>
              <option value="volunteer">Volunteer</option>
              <option value="winner">Winner</option>
              <option value="runner up">Runner Up</option>
            </select>

            <select
              value={attStatusFilter}
              onChange={(e) => setAttStatusFilter(e.target.value)}
              style={{ padding: '8px 12px', border: '2px solid var(--text-dark)', borderRadius: '6px', fontWeight: '700', background: 'var(--bg-main)' }}
            >
              <option value="all">All Status</option>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="certified">Certified</option>
            </select>
          </div>

          {/* ATTENDANCE TABLE / CARDS LIST */}
          <div style={{ display: 'grid', gap: '12px' }}>
            {filteredAttendees.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px', background: 'var(--bg-main)', border: '2px dashed var(--text-dark)', borderRadius: 'var(--radius-md)' }}>
                <p style={{ margin: 0, fontWeight: '700', color: 'var(--text-muted)' }}>
                  No students in this attendance sheet yet. Use "➕ Add Student / Volunteer" or approve incoming registrations.
                </p>
              </div>
            ) : (
              filteredAttendees.map((student) => (
                <div key={student.id} className="admin-item-card">
                  <div className="admin-item-user">
                    <div
                      className="admin-user-avatar"
                      style={{
                        background: student.present ? '#dcfce7' : '#fee2e2',
                        color: student.present ? '#166534' : '#991b1b'
                      }}
                    >
                      {student.name.charAt(0)}
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '15px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {student.name}
                        {student.teamName && (
                          <span style={{ fontSize: '11px', background: '#dbeafe', color: '#1e40af', padding: '1px 6px', borderRadius: '4px' }}>
                            {student.teamName}
                          </span>
                        )}
                        {student.certified && (
                          <span title="Fergusson College Certificate Issued" style={{ fontSize: '14px', color: '#d97706' }}>
                            🏅
                          </span>
                        )}
                      </h4>
                      <p style={{ margin: '2px 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                        Roll No: <strong>{student.rollNumber || 'N/A'}</strong> • {student.year || 'Student'} • {student.email}
                      </p>
                    </div>
                  </div>

                  <div>
                    <select
                      className={`badge-role ${student.role?.toLowerCase().replace(' ', '') || 'participant'}`}
                      value={student.role || 'Participant'}
                      onChange={(e) => handleRoleChange(student.id, e.target.value)}
                      style={{ padding: '5px 10px', fontWeight: '800', cursor: 'pointer' }}
                    >
                      <option value="Participant">👤 Participant</option>
                      <option value="Volunteer">🤝 Volunteer</option>
                      <option value="Winner">🏆 1st Winner</option>
                      <option value="Runner Up">🥈 Runner Up</option>
                    </select>
                  </div>

                  <div className="admin-actions">
                    {student.present ? (
                      <button className="ca-action-btn present" onClick={() => handleMarkAbsent(student.id)}>
                        ✅ Present
                      </button>
                    ) : (
                      <button className="ca-action-btn absent" onClick={() => handleMarkPresent(student.id)}>
                        ⬜ Mark Present
                      </button>
                    )}

                    {student.certified ? (
                      <button
                        className="ca-action-btn certified"
                        onClick={() =>
                          setCertModal({
                            isOpen: true,
                            mode: 'view',
                            student,
                            eventData: activeEvent
                          })
                        }
                      >
                        📜 View Certificate
                      </button>
                    ) : (
                      <button
                        className="ca-action-btn verify"
                        onClick={() => handleOpenCertify(student)}
                      >
                        🏅 Verify & Certify
                      </button>
                    )}

                    <button
                      className="ca-action-btn delete"
                      title="Remove from attendance sheet"
                      onClick={() => handleDeleteAttendee(student.id, student.name)}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* ADD STUDENT MODAL */}
          {showAddAttendeeModal && (
            <div className="cert-modal-overlay fade-in" onClick={() => setShowAddAttendeeModal(false)}>
              <div className="cert-modal-container pop-in" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '540px' }}>
                <div className="cert-modal-header">
                  <h3>➕ Add Student / Volunteer to Attendance</h3>
                  <button className="cert-modal-close-btn" onClick={() => setShowAddAttendeeModal(false)}>✕</button>
                </div>
                <div className="cert-modal-body">
                  <form onSubmit={handleAddManualAttendee} className="ca-media-form">
                    <div className="ca-form-group">
                      <label>Full Name *</label>
                      <input
                        placeholder="e.g. Aniket Deshpande"
                        value={newAttendee.name}
                        onChange={(e) => setNewAttendee({ ...newAttendee, name: e.target.value })}
                      />
                    </div>
                    <div className="ca-form-row">
                      <div className="ca-form-group">
                        <label>Roll Number / Student ID</label>
                        <input
                          placeholder="e.g. FC2024CS055"
                          value={newAttendee.rollNumber}
                          onChange={(e) => setNewAttendee({ ...newAttendee, rollNumber: e.target.value })}
                        />
                      </div>
                      <div className="ca-form-group">
                        <label>Class / Year</label>
                        <input
                          placeholder="e.g. 2nd Year B.Sc"
                          value={newAttendee.year}
                          onChange={(e) => setNewAttendee({ ...newAttendee, year: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="ca-form-row">
                      <div className="ca-form-group">
                        <label>Email Address *</label>
                        <input
                          type="email"
                          placeholder="aniket@student.edu"
                          value={newAttendee.email}
                          onChange={(e) => setNewAttendee({ ...newAttendee, email: e.target.value })}
                        />
                      </div>
                      <div className="ca-form-group">
                        <label>Category / Role</label>
                        <select
                          value={newAttendee.role}
                          onChange={(e) => setNewAttendee({ ...newAttendee, role: e.target.value })}
                        >
                          <option value="Participant">Participant</option>
                          <option value="Volunteer">Volunteer</option>
                          <option value="Winner">Winner</option>
                          <option value="Runner Up">Runner Up</option>
                        </select>
                      </div>
                    </div>
                    <button type="submit" className="ca-primary-btn" style={{ marginTop: '10px' }}>
                      ✓ Add to Attendance Sheet
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ══════════════════════════════════════════
          TAB 6: EVENTS & FESTS
      ══════════════════════════════════════════ */}
      {activeTab === 'events-fests' && (
        <section className="ca-section-card pop-in">
          <div className="ca-section-header">
            <h2>🎪 Competitions, Events & Fests ({eventsList.length})</h2>
            <button className="ca-primary-btn" onClick={() => setShowEventModal(true)}>
              + Create New Event / Competition
            </button>
          </div>

          <div style={{ display: 'grid', gap: '14px' }}>
            {eventsList.map((ev) => {
              const attendeesCount = (attendanceSheets[ev.id] || []).length
              const presentCount = (attendanceSheets[ev.id] || []).filter((s) => s.present).length
              const isLocked = closedEvents.includes(ev.title)

              return (
                <div key={ev.id} className="admin-item-card">
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <span className="badge-role winner">{ev.type || 'Event'}</span>
                      {isLocked && (
                        <span className="badge-role" style={{ background: '#fee2e2', color: '#dc2626' }}>
                          🔒 Registrations Full
                        </span>
                      )}
                    </div>
                    <h3 style={{ margin: '6px 0 2px 0' }}>{ev.title}</h3>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '13px' }}>
                      📍 {ev.location} • 📅 {ev.date} {ev.time ? `• ⏰ ${ev.time}` : ''}
                    </p>
                    <div style={{ marginTop: '6px', display: 'flex', gap: '12px', fontSize: '12px', fontWeight: '700' }}>
                      <span style={{ color: 'var(--primary)' }}>👥 {attendeesCount} Registered</span>
                      <span style={{ color: '#047857' }}>✅ {presentCount} Present</span>
                    </div>
                  </div>

                  <div className="admin-actions">
                    <button
                      className="ca-action-btn"
                      style={{ background: isLocked ? '#dcfce7' : '#fee2e2', color: isLocked ? '#166534' : '#991b1b' }}
                      onClick={() => handleToggleEventLock(ev.title)}
                    >
                      {isLocked ? '🔓 Open Registrations' : '🔒 Mark Full'}
                    </button>
                    <button
                      className="ca-action-btn present"
                      onClick={() => {
                        setSelectedEventId(ev.id)
                        setActiveTab('attendance')
                      }}
                    >
                      📝 Attendance Sheet
                    </button>
                    <button
                      className="ca-action-btn delete"
                      onClick={() => handleDeleteEvent(ev)}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* CREATE EVENT MODAL */}
          {showEventModal && (
            <div className="cert-modal-overlay fade-in" onClick={() => setShowEventModal(false)}>
              <div className="cert-modal-container pop-in" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '560px' }}>
                <div className="cert-modal-header">
                  <h3>🎪 Create New Event / Competition / Fest</h3>
                  <button className="cert-modal-close-btn" onClick={() => setShowEventModal(false)}>✕</button>
                </div>
                <div className="cert-modal-body">
                  <form onSubmit={handleCreateEvent} className="ca-media-form">
                    <div className="ca-form-group">
                      <label>Event Title *</label>
                      <input
                        placeholder="e.g. Fergusson Intra-College Volleyball Cup 2026"
                        value={newEventForm.title}
                        onChange={(e) => setNewEventForm({ ...newEventForm, title: e.target.value })}
                      />
                    </div>
                    <div className="ca-form-row">
                      <div className="ca-form-group">
                        <label>Date *</label>
                        <input
                          placeholder="e.g. OCT 28, 2026"
                          value={newEventForm.date}
                          onChange={(e) => setNewEventForm({ ...newEventForm, date: e.target.value })}
                        />
                      </div>
                      <div className="ca-form-group">
                        <label>Time</label>
                        <input
                          placeholder="e.g. 10:00 AM"
                          value={newEventForm.time}
                          onChange={(e) => setNewEventForm({ ...newEventForm, time: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="ca-form-group">
                      <label>Venue / Location</label>
                      <input
                        placeholder="e.g. Fergusson College Quadrangle"
                        value={newEventForm.location}
                        onChange={(e) => setNewEventForm({ ...newEventForm, location: e.target.value })}
                      />
                    </div>
                    <button type="submit" className="ca-primary-btn" style={{ marginTop: '10px' }}>
                      ✓ Create Event & Setup Sheet
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ══════════════════════════════════════════
          TAB 7: ADMIN PROFILE & SCOPED PERMISSIONS
      ══════════════════════════════════════════ */}
      {activeTab === 'profile' && (
        <section className="ca-section-card pop-in">
          <div className="ca-section-header">
            <h2>👤 Club & Sports Administrator Profile</h2>
          </div>

          <div className="ca-matrix-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
              <div className="ca-avatar" style={{ width: '54px', height: '54px', fontSize: '26px' }}>
                🛡️
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px' }}>{adminProfile.name}</h3>
                <p style={{ margin: '2px 0', color: 'var(--text-muted)', fontSize: '13px' }}>
                  {adminProfile.email} • {adminProfile.college}
                </p>
                <span className="badge-role winner">Assigned: {currentClub.name}</span>
              </div>
            </div>

            <h4 style={{ margin: '14px 0 6px 0', fontSize: '14px' }}>🛡️ Scope of Authorized Permissions</h4>
            <div className="ca-matrix-grid">
              <div className="ca-matrix-item" style={{ borderLeft: '4px solid #16a34a' }}>
                <span>✅</span> Post & Registration Form Studio (Single, Team & Ticket Options)
              </div>
              <div className="ca-matrix-item" style={{ borderLeft: '4px solid #16a34a' }}>
                <span>✅</span> Student & Squad Registration Approval + Capacity Locking
              </div>
              <div className="ca-matrix-item" style={{ borderLeft: '4px solid #16a34a' }}>
                <span>✅</span> Live Campus Sports Score Broadcasting (Real-time to Feed)
              </div>
              <div className="ca-matrix-item" style={{ borderLeft: '4px solid #16a34a' }}>
                <span>✅</span> Event Attendance Rostering & Fergusson Digital Certificates
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── FERGUSSON COLLEGE CERTIFICATE MODAL ── */}
      <CertificateModal
        isOpen={certModal.isOpen}
        mode={certModal.mode}
        student={certModal.student}
        eventData={certModal.eventData || activeEvent}
        clubName={currentClub.name}
        onClose={() => setCertModal({ isOpen: false, mode: 'view', student: null, eventData: null })}
        onConfirmCertify={handleConfirmCertify}
        onRevokeCertify={handleRevokeCertify}
      />
    </main>
  )
}

export default ClubAdmin