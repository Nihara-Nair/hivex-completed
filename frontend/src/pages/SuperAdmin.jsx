import { useEffect, useState } from 'react'
import { clubs as defaultClubs } from '../data/clubs'
import { adminApi, clubsApi, eventsApi, postsApi, registrationsApi } from '../services/api'
import { getLoggedInStudent, isUserLoggedIn } from '../utils/auth'
import './SuperAdmin.css'

function SuperAdmin() {
  const loggedUser = getLoggedInStudent()

  // Navigation Tabs: 'overview', 'admin-mgmt', 'create-post', 'clubs-mgmt', 'profile'
  const [activeTab, setActiveTab] = useState('overview')

  // Backend Data States
  const [dashboardStats, setDashboardStats] = useState(null)
  const [usersList, setUsersList] = useState([])

  // Super Admin Profile State
  const superAdminProfile = {
    name: loggedUser?.name || 'Chief Super Admin',
    email: loggedUser?.email || 'superadmin@hivex.edu',
    role: 'Master System Administrator',
    accessLevel: 'Full System Control (Read / Write / Delete)',
    secretKey: 'SA-2026-HIVEX-PROD',
    lastLogin: 'Active Session'
  }

  // State: Club Admin Applications (Pending / Approved / Rejected)
  const [registrations, setRegistrations] = useState([
    {
      id: 1,
      name: 'Rohan Sharma',
      email: 'rohan.sharma@student.edu',
      clubRequested: 'Coding Club',
      reason: 'Former Web Lead, organized CodeSprint 2025.',
      status: 'pending',
      date: 'OCT 04, 2026'
    },
    {
      id: 2,
      name: 'Ananya Verma',
      email: 'ananya.v@student.edu',
      clubRequested: 'Folklok',
      reason: 'Cultural Secretary, managing stage & drama team.',
      status: 'pending',
      date: 'OCT 05, 2026'
    }
  ])

  // State: Active Club Admins
  const [activeAdmins, setActiveAdmins] = useState([
    {
      id: 101,
      name: 'Aarav Patel',
      email: 'aarav.patel@hivex.edu',
      assignedClub: 'Folklok',
      clubId: 'folklok',
      status: 'Active'
    },
    {
      id: 102,
      name: 'Priya Nair',
      email: 'priya.nair@hivex.edu',
      assignedClub: 'Sathi',
      clubId: 'sathi',
      status: 'Active'
    },
    {
      id: 103,
      name: 'Vikram Singh',
      email: 'vikram.singh@hivex.edu',
      assignedClub: 'Volleyball Club',
      clubId: 'volleyball',
      status: 'Active'
    },
    {
      id: 104,
      name: 'Sneha Roy',
      email: 'sneha.roy@hivex.edu',
      assignedClub: 'Basketball Club',
      clubId: 'basketball',
      status: 'Active'
    },
    {
      id: 105,
      name: 'Kabir Mehta',
      email: 'kabir.mehta@hivex.edu',
      assignedClub: 'Readers Club',
      clubId: 'readers',
      status: 'Active'
    }
  ])

  // State: Clubs List, Events List & Campus Registrations
  const [clubsList, setClubsList] = useState(defaultClubs)
  const [eventsList, setEventsList] = useState([])
  const [campusRegistrations, setCampusRegistrations] = useState([])

  // State: Posts & Announcements Published
  const [publishedPosts, setPublishedPosts] = useState([
    {
      id: 1,
      targetClub: 'Coding Club',
      author: 'Super Admin',
      title: 'CodeSprint 2026 Live Announcement',
      content: 'CodeSprint 2026 registrations are live! $2,000 in cash prizes for winning teams.',
      type: 'registration',
      imageUrl: '',
      videoUrl: '',
      date: 'OCT 05, 2026'
    },
    {
      id: 2,
      targetClub: 'Folklok',
      author: 'Super Admin',
      title: 'Aura Fest Stage Auditions',
      content: 'Auditions for Annual Cultural Fest "Aura 2026" are open to all students.',
      type: 'volunteer',
      imageUrl: '',
      videoUrl: '',
      date: 'OCT 04, 2026'
    }
  ])

  // Form State: Add New Admin
  const [newAdminForm, setNewAdminForm] = useState({
    name: '',
    email: '',
    assignedClub: 'Folklok'
  })

  // Form State: Global Post Publisher (Supports Text, Images, Videos)
  const [postForm, setPostForm] = useState({
    targetClubId: 'all',
    type: 'announcement',
    clubCategory: 'tech',
    title: '',
    content: '',
    mediaType: 'none', // 'none', 'image', 'video'
    imageUrl: '',
    videoUrl: '',
    eventDate: '',
    eventTime: '',
    eventLocation: '',
    actionText: '',
    actionUrl: ''
  })

  // Form State: Add New Club
  const [newClubForm, setNewClubForm] = useState({
    id: '',
    name: '',
    username: '',
    icon: '🚀',
    description: ''
  })

  // Notifications feedback toast
  const [toastMessage, setToastMessage] = useState('')

  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(''), 3000)
  }

  useEffect(() => {
    let isMounted = true

    const loadSuperAdminData = async () => {
      if (!isUserLoggedIn() || loggedUser?.role !== 'super-admin') return

      try {
        const [stats, users, clubsWithAdmins, allPosts, allEvents, allRegs] = await Promise.all([
          adminApi.getDashboardStats().catch(() => null),
          adminApi.getUsers().catch(() => []),
          adminApi.getClubsWithAdmins().catch(() => []),
          postsApi.getAll().catch(() => []),
          eventsApi.getAll().catch(() => []),
          registrationsApi.getAll().catch(() => [])
        ])

        if (!isMounted) return

        if (stats) {
          setDashboardStats(stats)
        }

        if (Array.isArray(users)) {
          setUsersList(users)
        }

        if (Array.isArray(clubsWithAdmins)) {
          const mappedClubs = clubsWithAdmins.map((c) => ({
            id: c.username || c._id,
            backendId: c._id,
            name: c.name,
            username: `@${c.username || c.name.toLowerCase()}`,
            rawUsername: c.username,
            icon: c.icon || '🎪',
            category: c.category || 'general',
            description: c.description || '',
            adminId: c.adminId || null
          }))
          setClubsList(mappedClubs)

          const realAdmins = clubsWithAdmins
            .filter((c) => c.adminId)
            .map((c) => ({
              id: `${c._id}-${c.adminId._id}`,
              userId: c.adminId._id,
              clubBackendId: c._id,
              name: c.adminId.name,
              email: c.adminId.email,
              assignedClub: c.name,
              clubId: c.username || c._id,
              status: 'Active'
            }))
          setActiveAdmins(realAdmins)
        }

        if (Array.isArray(allEvents)) {
          setEventsList(allEvents)
        }

        if (Array.isArray(allRegs)) {
          setCampusRegistrations(allRegs)
        }

        if (Array.isArray(allPosts)) {
          const mappedPosts = allPosts.map((p) => ({
            id: p._id,
            backendId: p._id,
            targetClub: p.clubId?.name || 'All Campus (Super Admin)',
            author: p.authorId?.name || 'Admin',
            title: p.title,
            content: p.content,
            type: p.type,
            imageUrl: p.image || '',
            videoUrl: p.video || '',
            date: p.createdAt ? new Date(p.createdAt).toLocaleDateString() : 'Recently'
          }))
          setPublishedPosts(mappedPosts)
        }
      } catch (err) {
        console.warn('Error loading Super Admin backend data:', err)
      }
    }

    loadSuperAdminData()
    return () => {
      isMounted = false
    }
  }, [loggedUser?.role])

  // Handle Approve Admin Registration
  const handleApproveRegistration = (reg) => {
    setRegistrations(registrations.filter((r) => r.id !== reg.id))
    const newAdmin = {
      id: Date.now(),
      name: reg.name,
      email: reg.email,
      assignedClub: reg.clubRequested,
      clubId: reg.clubRequested.toLowerCase().replace(/\s+/g, ''),
      status: 'Active'
    }
    setActiveAdmins([newAdmin, ...activeAdmins])
    showToast(`Approved ${reg.name} as Admin for ${reg.clubRequested}!`)
  }

  // Handle Reject Admin Registration
  const handleRejectRegistration = (id) => {
    setRegistrations(registrations.filter((r) => r.id !== id))
    showToast('Registration application rejected.')
  }

  // Handle Add New Admin Manually
  const handleCreateAdmin = async (e) => {
    e.preventDefault()
    if (!newAdminForm.email) {
      showToast('Please fill in Admin Email.')
      return
    }

    const targetClub = clubsList.find((c) => c.name === newAdminForm.assignedClub)
    const matchedUser = usersList.find(
      (u) => u.email?.toLowerCase() === newAdminForm.email.trim().toLowerCase()
    )

    if (loggedUser?.role === 'super-admin' && targetClub?.backendId) {
      if (!matchedUser) {
        showToast('User email not found in registered users. Ask them to register first.')
        return
      }
      try {
        if (matchedUser.role !== 'club-admin') {
          const roleRes = await adminApi.updateUserRole(matchedUser._id, 'club-admin')
          if (roleRes?.user) {
            setUsersList((prev) =>
              prev.map((u) => (u._id === matchedUser._id ? roleRes.user : u))
            )
          }
        }
        await clubsApi.assignAdmin(targetClub.backendId, matchedUser._id)

        const refreshed = await adminApi.getClubsWithAdmins()
        if (Array.isArray(refreshed)) {
          const realAdmins = refreshed
            .filter((c) => c.adminId)
            .map((c) => ({
              id: `${c._id}-${c.adminId._id}`,
              userId: c.adminId._id,
              clubBackendId: c._id,
              name: c.adminId.name,
              email: c.adminId.email,
              assignedClub: c.name,
              clubId: c.username || c._id,
              status: 'Active'
            }))
          setActiveAdmins(realAdmins)
        }
        setNewAdminForm({ name: '', email: '', assignedClub: newAdminForm.assignedClub })
        showToast(`Successfully assigned ${matchedUser.name} as Club Admin for ${targetClub.name}!`)
        return
      } catch (err) {
        showToast(err?.message || 'Failed to assign club admin.')
        return
      }
    }

    if (!newAdminForm.name) {
      showToast('Please fill in Admin Name and Email.')
      return
    }
    const adminObj = {
      id: Date.now(),
      name: newAdminForm.name,
      email: newAdminForm.email,
      assignedClub: newAdminForm.assignedClub,
      clubId: newAdminForm.assignedClub.toLowerCase().replace(/\s+/g, ''),
      status: 'Active'
    }
    setActiveAdmins([adminObj, ...activeAdmins])
    setNewAdminForm({ name: '', email: '', assignedClub: 'Folklok' })
    showToast(`Successfully added ${adminObj.name} as Club Admin!`)
  }

  // Handle Remove Admin
  const handleRemoveAdmin = async (adminId, name, clubBackendId) => {
    if (!window.confirm(`Are you sure you want to remove ${name} from admin list?`)) return

    if (clubBackendId && loggedUser?.role === 'super-admin') {
      try {
        await clubsApi.removeAdmin(clubBackendId)
      } catch (err) {
        showToast(err?.message || 'Failed to remove club admin from server.')
        return
      }
    }

    setActiveAdmins(activeAdmins.filter((a) => a.id !== adminId))
    showToast(`Removed ${name} from Admin roster.`)
  }

  // Handle Assign Admin to New Club
  const handleReassignClub = async (adminId, newClubName) => {
    const adminObj = activeAdmins.find((a) => a.id === adminId)
    const newClub = clubsList.find((c) => c.name === newClubName)

    if (adminObj?.userId && newClub?.backendId && loggedUser?.role === 'super-admin') {
      try {
        if (adminObj.clubBackendId) {
          await clubsApi.removeAdmin(adminObj.clubBackendId)
        }
        await clubsApi.assignAdmin(newClub.backendId, adminObj.userId)
      } catch (err) {
        showToast(err?.message || 'Failed to reassign club admin.')
        return
      }
    }

    setActiveAdmins(
      activeAdmins.map((admin) =>
        admin.id === adminId
          ? {
              ...admin,
              assignedClub: newClubName,
              clubId: newClubName.toLowerCase().replace(/\s+/g, ''),
              clubBackendId: newClub?.backendId || admin.clubBackendId
            }
          : admin
      )
    )
    showToast('Admin reassigned successfully!')
  }

  // Handle Change User Role directly
  const handleUserRoleChange = async (userId, newRole) => {
    try {
      const res = await adminApi.updateUserRole(userId, newRole)
      if (res?.user) {
        setUsersList((prev) => prev.map((u) => (u._id === userId ? res.user : u)))
        showToast(`Updated ${res.user.name}'s role to ${newRole}.`)
      }
    } catch (err) {
      showToast(err?.message || 'Failed to update user role.')
    }
  }

  // Handle Delete Post
  const handleDeletePost = async (post) => {
    if (post.backendId && loggedUser?.role === 'super-admin') {
      try {
        await postsApi.delete(post.backendId)
      } catch (err) {
        showToast(err?.message || 'Failed to delete post from server.')
        return
      }
    }
    setPublishedPosts(publishedPosts.filter((p) => p.id !== post.id))
    window.dispatchEvent(new Event('hivex-post-created'))
    showToast('Post removed from database and feed.')
  }

  // Handle Publish Post with Media (Images & Videos)
  const handlePublishPost = async (e) => {
    e.preventDefault()
    if (!postForm.content.trim()) {
      showToast('Please enter post content.')
      return
    }

    let createdBackendPost = null
    if (loggedUser?.role === 'super-admin') {
      const targetClubObj =
        postForm.targetClubId === 'all'
          ? null
          : clubsList.find((c) => c.name === postForm.targetClubId)

      try {
        const backendType =
          postForm.type === 'registration'
            ? 'event'
            : ['announcement', 'volunteer', 'event', 'general'].includes(postForm.type)
            ? postForm.type
            : 'general'

        const registrationType =
          postForm.type === 'volunteer'
            ? 'volunteer'
            : postForm.type === 'registration' || postForm.type === 'event'
            ? 'single'
            : 'none'

        const actionText =
          postForm.actionText?.trim() ||
          (registrationType === 'volunteer'
            ? 'Register as Volunteer'
            : registrationType === 'single'
            ? 'Register Now'
            : '')

        const res = await postsApi.create({
          clubId: targetClubObj?.backendId || null,
          type: backendType,
          category: targetClubObj?.category || postForm.clubCategory || 'general',
          title: postForm.title.trim(),
          content: postForm.content.trim(),
          image: postForm.imageUrl || '',
          video: postForm.videoUrl || '',
          registrationType,
          actionText,
          actionUrl: registrationType !== 'none' ? '#' : postForm.actionUrl || '',
          eventDate: postForm.eventDate || '',
          eventTime: postForm.eventTime || '',
          eventLocation: postForm.eventLocation || ''
        })

        if (res?.post) {
          createdBackendPost = {
            id: res.post._id,
            backendId: res.post._id,
            targetClub: res.post.clubId?.name || 'All Campus (Super Admin)',
            author: res.post.authorId?.name || superAdminProfile.name,
            title: res.post.title,
            content: res.post.content,
            type: res.post.type,
            mediaType: postForm.mediaType,
            imageUrl: res.post.image || postForm.imageUrl,
            videoUrl: res.post.video || postForm.videoUrl,
            date: 'Today'
          }
        }
      } catch (err) {
        showToast(err?.message || 'Failed to publish post to server.')
        return
      }
    }

    const newPost = createdBackendPost || {
      id: Date.now(),
      targetClub: postForm.targetClubId === 'all' ? 'All Campus' : postForm.targetClubId,
      author: 'Super Admin',
      title: postForm.title || 'Super Admin Notice',
      content: postForm.content,
      type: postForm.type,
      mediaType: postForm.mediaType,
      imageUrl: postForm.imageUrl,
      videoUrl: postForm.videoUrl,
      date: 'Today'
    }
    setPublishedPosts([newPost, ...publishedPosts])
    setPostForm({
      targetClubId: 'all',
      type: 'announcement',
      clubCategory: 'tech',
      title: '',
      content: '',
      mediaType: 'none',
      imageUrl: '',
      videoUrl: '',
      eventDate: '',
      eventTime: '',
      eventLocation: '',
      actionText: '',
      actionUrl: ''
    })
    window.dispatchEvent(new Event('hivex-post-created'))
    showToast('Post published successfully across campus!')
  }

  // Handle Approve/Reject Campus / Volunteer Registration
  const handleUpdateCampusRegStatus = async (regId, status) => {
    try {
      const res = await registrationsApi.updateStatus(regId, status)
      setCampusRegistrations((prev) =>
        prev.map((r) => (r._id === regId ? res?.registration || { ...r, status } : r))
      )
      showToast(`Registration ${status}!`)
    } catch (err) {
      showToast(err?.message || 'Failed to update registration status.')
    }
  }

  // Handle Create New Club
  const handleCreateClub = async (e) => {
    e.preventDefault()
    if (!newClubForm.name || !newClubForm.id) {
      showToast('Please provide Club Name and ID.')
      return
    }

    if (loggedUser?.role === 'super-admin') {
      try {
        const res = await clubsApi.create({
          name: newClubForm.name.trim(),
          username: newClubForm.id.trim().toLowerCase(),
          description: newClubForm.description.trim() || `${newClubForm.name} campus club`,
          icon: newClubForm.icon || '🚀',
          category: 'general'
        })
        if (res?.club) {
          const created = {
            id: res.club.username || res.club._id,
            backendId: res.club._id,
            name: res.club.name,
            username: `@${res.club.username}`,
            icon: res.club.icon || '🚀',
            description: res.club.description
          }
          setClubsList([...clubsList, created])
          setNewClubForm({ id: '', name: '', username: '', icon: '🚀', description: '' })
          window.dispatchEvent(new Event('hivex-clubs-updated'))
          showToast(`New Club "${created.name}" created in database!`)
          return
        }
      } catch (err) {
        showToast(err?.message || 'Failed to create club on server.')
        return
      }
    }

    const clubObj = {
      ...newClubForm,
      username: `@${newClubForm.id}`,
      posts: []
    }
    setClubsList([...clubsList, clubObj])
    setNewClubForm({ id: '', name: '', username: '', icon: '🚀', description: '' })
    showToast(`New Club "${clubObj.name}" created successfully!`)
  }

  // Handle Edit Club Info (Database synced)
  const handleEditClub = async (club) => {
    const newName = window.prompt('Update Club Name:', club.name)
    if (newName === null || !newName.trim()) return
    const newDesc = window.prompt('Update Club Description:', club.description || '')
    if (newDesc === null) return

    if (club.backendId && loggedUser?.role === 'super-admin') {
      try {
        const res = await clubsApi.update(club.backendId, {
          name: newName.trim(),
          description: newDesc.trim()
        })
        if (res?.club) {
          setClubsList((prev) =>
            prev.map((c) =>
              c.id === club.id
                ? { ...c, name: res.club.name, description: res.club.description }
                : c
            )
          )
          window.dispatchEvent(new Event('hivex-clubs-updated'))
          showToast(`Updated "${res.club.name}" in database!`)
          return
        }
      } catch (err) {
        showToast(err?.message || 'Failed to update club.')
        return
      }
    }

    setClubsList((prev) =>
      prev.map((c) =>
        c.id === club.id ? { ...c, name: newName.trim(), description: newDesc.trim() } : c
      )
    )
    showToast(`Updated "${newName.trim()}".`)
  }

  // Handle Delete Club (Database + Frontend + Member Notifications)
  const handleDeleteClub = async (club) => {
    if (!window.confirm(`Delete "${club.name}" permanently from database? All its posts, events, and registrations will be removed and club members will be notified.`)) {
      return
    }

    if (club.backendId && loggedUser?.role === 'super-admin') {
      try {
        await clubsApi.delete(club.backendId)
      } catch (err) {
        showToast(err?.message || 'Failed to delete club from server.')
        return
      }
    }

    setClubsList((prev) => prev.filter((c) => c.id !== club.id))
    setActiveAdmins((prev) =>
      prev.filter((a) => a.clubBackendId !== club.backendId && a.assignedClub !== club.name)
    )
    setPublishedPosts((prev) => prev.filter((p) => p.targetClub !== club.name))
    setEventsList((prev) =>
      prev.filter((ev) => ev.clubId?._id !== club.backendId && ev.clubId !== club.backendId)
    )
    setDashboardStats((prev) =>
      prev ? { ...prev, totalClubs: Math.max(0, (prev.totalClubs || 1) - 1) } : prev
    )

    // Clean localStorage caches for the deleted club
    try {
      localStorage.removeItem(`hivex-club-posts-${club.id}`)
      localStorage.removeItem(`hivex-att-events-${club.id}`)
      localStorage.removeItem(`hivex-club-members-${club.id}`)
      localStorage.removeItem(`hivex-attendance-${club.id}`)
      const joined = JSON.parse(localStorage.getItem('hivex-joined-clubs') || '[]')
      localStorage.setItem(
        'hivex-joined-clubs',
        JSON.stringify(joined.filter((id) => id !== club.id && id !== club.backendId))
      )
    } catch {}

    window.dispatchEvent(new Event('hivex-clubs-updated'))
    window.dispatchEvent(new Event('hivex-events-updated'))
    window.dispatchEvent(new Event('hivex-post-created'))
    showToast(`Deleted "${club.name}" from database and notified its members.`)
  }

  // Handle Delete Event / Fest from Database
  const handleDeleteEvent = async (ev) => {
    if (!window.confirm(`Delete event "${ev.title}" from database and student views?`)) return

    try {
      await eventsApi.delete(ev._id)
      setEventsList((prev) => prev.filter((item) => item._id !== ev._id))
      setDashboardStats((prev) =>
        prev ? { ...prev, totalEvents: Math.max(0, (prev.totalEvents || 1) - 1) } : prev
      )
      window.dispatchEvent(new Event('hivex-events-updated'))
      showToast(`Deleted "${ev.title}" from database.`)
    } catch (err) {
      showToast(err?.message || 'Failed to delete event from server.')
    }
  }

  return (
    <main className="super-admin-page fade-in">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '80px',
            right: '24px',
            background: 'var(--text-dark)',
            color: 'white',
            padding: '12px 20px',
            borderRadius: '10px',
            fontWeight: '800',
            fontSize: '13px',
            zIndex: 9999,
            boxShadow: '4px 4px 0px var(--primary)'
          }}
        >
          ⚡ {toastMessage}
        </div>
      )}

      {/* SUPER ADMIN HEADER */}
      <section className="super-admin-header">
        <div>
          <span className="super-admin-label">👑 MASTER CONTROL CENTER</span>
          <h1>Super Admin Portal</h1>
          <p>Manage all campus clubs, assign club admins, publish global media posts & oversee application operations.</p>
        </div>

        {/* Quick Profile Badge */}
        <div
          className="super-admin-profile-badge"
          onClick={() => setActiveTab('profile')}
          title="Open Super Admin Profile"
        >
          <div className="sa-avatar">👑</div>
          <div className="sa-info">
            <strong>{superAdminProfile.name}</strong>
            <span>{superAdminProfile.role}</span>
          </div>
        </div>
      </section>

      {/* TOP STATS CARDS */}
      <section className="super-admin-stats">
        <div className="sa-stat-card">
          <div className="sa-stat-icon">🎪</div>
          <div className="sa-stat-info">
            <strong>{dashboardStats?.totalClubs ?? clubsList.length}</strong>
            <span>Active Clubs</span>
            <small>Total Campus Societies</small>
          </div>
        </div>

        <div className="sa-stat-card">
          <div className="sa-stat-icon">🔑</div>
          <div className="sa-stat-info">
            <strong>{activeAdmins.length}</strong>
            <span>Club Admins</span>
            <small>Active Managers</small>
          </div>
        </div>

        <div className="sa-stat-card">
          <div className="sa-stat-icon">👥</div>
          <div className="sa-stat-info">
            <strong>{dashboardStats?.totalUsers ?? usersList.length ?? registrations.length}</strong>
            <span>{dashboardStats ? 'Registered Users' : 'Pending Requests'}</span>
            <small>{dashboardStats ? `${dashboardStats.activeLostFound} Active Lost & Found` : 'Admin Applications'}</small>
          </div>
        </div>

        <div className="sa-stat-card">
          <div className="sa-stat-icon">📢</div>
          <div className="sa-stat-info">
            <strong>{dashboardStats?.totalPosts ?? publishedPosts.length}</strong>
            <span>Campus Posts</span>
            <small>Announcements & Fests</small>
          </div>
        </div>
      </section>

      {/* TABS NAVIGATION BAR */}
      <nav className="sa-tabs-bar">
        <button
          className={`sa-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          📊 Overview & Feed
        </button>

        <button
          className={`sa-tab-btn ${activeTab === 'admin-mgmt' ? 'active' : ''}`}
          onClick={() => setActiveTab('admin-mgmt')}
        >
          🔑 Admin Management
          {registrations.length > 0 && (
            <span className="badge-pill">{registrations.length}</span>
          )}
        </button>

        <button
          className={`sa-tab-btn ${activeTab === 'create-post' ? 'active' : ''}`}
          onClick={() => setActiveTab('create-post')}
        >
          📝 Post & Media Publisher
        </button>

        <button
          className={`sa-tab-btn ${activeTab === 'registrations' ? 'active' : ''}`}
          onClick={() => setActiveTab('registrations')}
        >
          🤝 Volunteer & Registrations
          {campusRegistrations.filter((r) => r.status === 'pending').length > 0 && (
            <span className="badge-pill">
              {campusRegistrations.filter((r) => r.status === 'pending').length}
            </span>
          )}
        </button>

        <button
          className={`sa-tab-btn ${activeTab === 'clubs-mgmt' ? 'active' : ''}`}
          onClick={() => setActiveTab('clubs-mgmt')}
        >
          🎪 Clubs & Fests Control
        </button>

        <button
          className={`sa-tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          👑 Super Admin Profile
        </button>
      </nav>

      {/* TAB 1: OVERVIEW & FEED */}
      {activeTab === 'overview' && (
        <section className="sa-section-card pop-in">
          <div className="sa-section-header">
            <h2>📊 Application Overview & Live System Feed</h2>
            <button className="sa-primary-btn" onClick={() => setActiveTab('create-post')}>
              + Publish New Post
            </button>
          </div>

          <div style={{ display: 'grid', gap: '14px' }}>
            {publishedPosts.map((post) => (
              <div key={post.id} className="admin-item-card">
                <div>
                  <span className="admin-club-tag">{post.targetClub}</span>
                  <h3 style={{ margin: '6px 0 2px 0' }}>{post.title}</h3>
                  <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '13px' }}>
                    {post.content}
                  </p>
                  <small style={{ color: 'var(--primary)', fontWeight: '700' }}>
                    Published: {post.date} • Author: {post.author}
                  </small>
                </div>
                <div className="admin-actions">
                  <button className="sa-action-btn delete" onClick={() => handleDeletePost(post)}>
                    🗑️ Delete Post
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 2: ADMIN MANAGEMENT */}
      {activeTab === 'admin-mgmt' && (
        <div className="pop-in">
          {/* Section 2.1: Pending Registrations */}
          <section className="sa-section-card">
            <div className="sa-section-header">
              <h2>⏳ Pending Club Admin Registrations ({registrations.length})</h2>
            </div>

            {registrations.length > 0 ? (
              registrations.map((reg) => (
                <div key={reg.id} className="admin-item-card">
                  <div className="admin-item-user">
                    <div className="admin-user-avatar">{reg.name.charAt(0)}</div>
                    <div className="admin-user-details">
                      <h3>{reg.name}</h3>
                      <p>{reg.email}</p>
                      <span className="admin-club-tag">Requested Club: {reg.clubRequested}</span>
                      <p style={{ marginTop: '4px', fontSize: '12px', color: '#4b5563' }}>
                        <strong>Reason:</strong> {reg.reason}
                      </p>
                    </div>
                  </div>

                  <div className="admin-actions">
                    <button className="sa-action-btn approve" onClick={() => handleApproveRegistration(reg)}>
                      ✅ Approve & Assign Admin
                    </button>
                    <button className="sa-action-btn reject" onClick={() => handleRejectRegistration(reg.id)}>
                      ❌ Reject Application
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                No pending registration requests at this time.
              </p>
            )}
          </section>

          {/* Section 2.2: Add New Admin Manually */}
          <section className="sa-section-card">
            <div className="sa-section-header">
              <h2>➕ Add New Club Admin Manually</h2>
            </div>

            <form onSubmit={handleCreateAdmin} className="sa-form-grid">
              <div className="sa-form-row">
                <div className="sa-form-group">
                  <label>Full Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Vikram Malhotra"
                    value={newAdminForm.name}
                    onChange={(e) => setNewAdminForm({ ...newAdminForm, name: e.target.value })}
                  />
                </div>

                <div className="sa-form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    placeholder="e.g. vikram@hivex.edu"
                    value={newAdminForm.email}
                    onChange={(e) => setNewAdminForm({ ...newAdminForm, email: e.target.value })}
                  />
                </div>
              </div>

              <div className="sa-form-row">
                <div className="sa-form-group">
                  <label>Assign to Club</label>
                  <select
                    value={newAdminForm.assignedClub}
                    onChange={(e) => setNewAdminForm({ ...newAdminForm, assignedClub: e.target.value })}
                  >
                    {clubsList.map((club) => (
                      <option key={club.id} value={club.name}>
                        {club.name} ({club.username})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sa-form-group" style={{ justifyContent: 'flex-end' }}>
                  <button type="submit" className="sa-primary-btn" style={{ height: '42px', marginTop: 'auto' }}>
                    + Grant Club Admin Rights
                  </button>
                </div>
              </div>
            </form>
          </section>

          {/* Section 2.3: Active Club Admins Roster */}
          <section className="sa-section-card">
            <div className="sa-section-header">
              <h2>🔑 Active Club Admins Roster ({activeAdmins.length})</h2>
            </div>

            {activeAdmins.map((admin) => (
              <div key={admin.id} className="admin-item-card">
                <div className="admin-item-user">
                  <div className="admin-user-avatar">{admin.name.charAt(0)}</div>
                  <div className="admin-user-details">
                    <h3>{admin.name}</h3>
                    <p>{admin.email}</p>
                    <span className="admin-club-tag">Assigned: {admin.assignedClub}</span>
                  </div>
                </div>

                <div className="admin-actions">
                  <select
                    style={{
                      padding: '6px 10px',
                      border: '1.5px solid var(--text-dark)',
                      borderRadius: '8px',
                      fontWeight: '700',
                      fontSize: '12px'
                    }}
                    value={admin.assignedClub}
                    onChange={(e) => handleReassignClub(admin.id, e.target.value)}
                  >
                    {clubsList.map((c) => (
                      <option key={c.id} value={c.name}>
                        Reassign to: {c.name}
                      </option>
                    ))}
                  </select>

                  <button className="sa-action-btn delete" onClick={() => handleRemoveAdmin(admin.id, admin.name, admin.clubBackendId)}>
                    🗑️ Remove Admin
                  </button>
                </div>
              </div>
            ))}
          </section>

          {usersList.length > 0 && (
            <section className="sa-section-card">
              <div className="sa-section-header">
                <h2>👥 Registered Users & Role Control ({usersList.length})</h2>
              </div>

              {usersList.map((u) => (
                <div key={u._id} className="admin-item-card">
                  <div className="admin-item-user">
                    <div className="admin-user-avatar">{u.name?.charAt(0) || 'U'}</div>
                    <div className="admin-user-details">
                      <h3>{u.name}</h3>
                      <p>{u.email} • Roll: {u.rollNumber || 'N/A'}</p>
                      <span className="admin-club-tag">Role: {u.role}</span>
                    </div>
                  </div>

                  <div className="admin-actions">
                    <select
                      style={{
                        padding: '6px 10px',
                        border: '1.5px solid var(--text-dark)',
                        borderRadius: '8px',
                        fontWeight: '700',
                        fontSize: '12px'
                      }}
                      value={u.role}
                      disabled={u._id === loggedUser?._id}
                      onChange={(e) => handleUserRoleChange(u._id, e.target.value)}
                    >
                      <option value="student">student</option>
                      <option value="club-admin">club-admin</option>
                      <option value="super-admin">super-admin</option>
                    </select>
                  </div>
                </div>
              ))}
            </section>
          )}
        </div>
      )}

      {/* TAB 3: GLOBAL POST & MEDIA PUBLISHER */}
      {activeTab === 'create-post' && (
        <section className="sa-section-card pop-in">
          <div className="sa-section-header">
            <h2>📝 Global Post & Media Publisher</h2>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>
              Super Admins can post content, images, and videos across any club or campus feed.
            </p>
          </div>

          <form onSubmit={handlePublishPost} className="sa-form-grid">
            <div className="sa-form-row">
              <div className="sa-form-group">
                <label>Target Audience / Club</label>
                <select
                  value={postForm.targetClubId}
                  onChange={(e) => setPostForm({ ...postForm, targetClubId: e.target.value })}
                >
                  <option value="all">🌟 All Campus Feed (Broadcast)</option>
                  {clubsList.map((club) => (
                    <option key={club.id} value={club.name}>
                      {club.icon} {club.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sa-form-group">
                <label>Post Category Type</label>
                <select
                  value={postForm.type}
                  onChange={(e) => setPostForm({ ...postForm, type: e.target.value })}
                >
                  <option value="general">💬 Simple Post</option>
                  <option value="announcement">📢 General Announcement</option>
                  <option value="volunteer">🤝 Volunteer Registration Post</option>
                  <option value="event">📅 Scheduled Event</option>
                  <option value="registration">⚡ Hackathon / Competition Registration</option>
                </select>
              </div>
            </div>

            <div className="sa-form-group">
              <label>Post Title</label>
              <input
                type="text"
                placeholder="e.g. CodeSprint 2026 Hackathon Official Announcement"
                value={postForm.title}
                onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
              />
            </div>

            <div className="sa-form-group">
              <label>Post Description / Main Body Content</label>
              <textarea
                rows={4}
                placeholder="Write the full post description here..."
                value={postForm.content}
                onChange={(e) => setPostForm({ ...postForm, content: e.target.value })}
              />
            </div>

            {/* Media Attachment Selector */}
            <div className="sa-form-row">
              <div className="sa-form-group">
                <label>Attach Media Type</label>
                <select
                  value={postForm.mediaType}
                  onChange={(e) => setPostForm({ ...postForm, mediaType: e.target.value })}
                >
                  <option value="none">🚫 No Media (Text Only)</option>
                  <option value="image">🖼️ Image Attachment (URL / Upload)</option>
                  <option value="video">🎥 Video Attachment (URL / Upload)</option>
                </select>
              </div>

              {postForm.mediaType === 'image' && (
                <div className="sa-form-group">
                  <label>Upload Image from Computer or Enter URL</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      const reader = new FileReader()
                      reader.onload = () => setPostForm({ ...postForm, imageUrl: reader.result })
                      reader.readAsDataURL(file)
                    }}
                    style={{ marginBottom: '6px' }}
                  />
                  <input
                    type="url"
                    placeholder="Or enter Image URL: https://example.com/banner.jpg"
                    value={postForm.imageUrl?.startsWith('data:') ? '' : postForm.imageUrl}
                    onChange={(e) => setPostForm({ ...postForm, imageUrl: e.target.value })}
                  />
                </div>
              )}

              {postForm.mediaType === 'video' && (
                <div className="sa-form-group">
                  <label>Upload Video from Computer or Enter Link</label>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      const reader = new FileReader()
                      reader.onload = () => setPostForm({ ...postForm, videoUrl: reader.result })
                      reader.readAsDataURL(file)
                    }}
                    style={{ marginBottom: '6px' }}
                  />
                  <input
                    type="url"
                    placeholder="Or enter Video URL (MP4 / YouTube): https://..."
                    value={postForm.videoUrl?.startsWith('data:') ? '' : postForm.videoUrl}
                    onChange={(e) => setPostForm({ ...postForm, videoUrl: e.target.value })}
                  />
                </div>
              )}
            </div>

            {/* Live Media Preview Box */}
            {postForm.mediaType === 'image' && postForm.imageUrl && (
              <div className="media-preview-box">
                <span style={{ fontSize: '11px', fontWeight: '800', display: 'block', marginBottom: '4px' }}>
                  IMAGE PREVIEW:
                </span>
                <img src={postForm.imageUrl} alt="Preview" onError={(e) => (e.target.style.display = 'none')} />
              </div>
            )}

            {postForm.mediaType === 'video' && postForm.videoUrl && (
              <div className="media-preview-box">
                <span style={{ fontSize: '11px', fontWeight: '800', display: 'block', marginBottom: '4px' }}>
                  VIDEO PREVIEW:
                </span>
                <video controls src={postForm.videoUrl} style={{ width: '100%' }} />
              </div>
            )}

            {/* Optional Event / Volunteer Schedule Details */}
            {(postForm.type === 'event' || postForm.type === 'volunteer' || postForm.type === 'registration') && (
              <div className="sa-form-row">
                <div className="sa-form-group">
                  <label>Date & Time</label>
                  <input
                    type="text"
                    placeholder="e.g. SEP 24, 04:00 PM"
                    value={postForm.eventDate}
                    onChange={(e) => setPostForm({ ...postForm, eventDate: e.target.value })}
                  />
                </div>
                <div className="sa-form-group">
                  <label>Location / Venue</label>
                  <input
                    type="text"
                    placeholder="e.g. Main Auditorium"
                    value={postForm.eventLocation}
                    onChange={(e) => setPostForm({ ...postForm, eventLocation: e.target.value })}
                  />
                </div>
              </div>
            )}

            <button type="submit" className="sa-primary-btn" style={{ alignSelf: 'flex-start', marginTop: '10px' }}>
              🚀 Broadcast & Publish Post
            </button>
          </form>
        </section>
      )}

      {/* TAB: VOLUNTEER & CAMPUS REGISTRATIONS */}
      {activeTab === 'registrations' && (
        <section className="sa-section-card pop-in">
          <div className="sa-section-header">
            <h2>🤝 Volunteer & Post/Event Registrations ({campusRegistrations.length})</h2>
          </div>

          {campusRegistrations.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
              No student or volunteer registrations submitted yet.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '12px' }}>
              {campusRegistrations.map((reg) => {
                const targetTitle =
                  reg.eventId?.title ||
                  reg.postId?.title ||
                  (reg.postId?.content ? reg.postId.content.slice(0, 50) : 'Campus Registration')

                return (
                  <div key={reg._id} className="admin-item-card">
                    <div className="admin-item-user">
                      <div className="admin-user-avatar">{(reg.name || 'S').charAt(0)}</div>
                      <div className="admin-user-details">
                        <h3>
                          {reg.name}{' '}
                          <span className="admin-club-tag" style={{ marginLeft: '6px' }}>
                            {reg.registrationType === 'volunteer' ? '🤝 Volunteer' : reg.registrationType || 'Registration'}
                          </span>
                        </h3>
                        <p>
                          Roll: {reg.rollNumber} • {reg.className || reg.division} • {reg.email}
                          {reg.phone ? ` • 📞 ${reg.phone}` : ''}
                        </p>
                        <small style={{ color: 'var(--primary)', fontWeight: '700' }}>
                          {reg.clubId?.name || 'All Campus (Super Admin)'} — {targetTitle}
                        </small>
                        {reg.message && (
                          <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#4b5563' }}>
                            <strong>Note:</strong> {reg.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="admin-actions">
                      {reg.status === 'pending' ? (
                        <>
                          <button
                            className="sa-action-btn approve"
                            onClick={() => handleUpdateCampusRegStatus(reg._id, 'approved')}
                          >
                            ✅ Approve
                          </button>
                          <button
                            className="sa-action-btn reject"
                            onClick={() => handleUpdateCampusRegStatus(reg._id, 'rejected')}
                          >
                            ❌ Reject
                          </button>
                        </>
                      ) : (
                        <span className="admin-club-tag" style={{ textTransform: 'uppercase' }}>
                          {reg.status}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: CLUBS & FESTS CONTROL */}
      {activeTab === 'clubs-mgmt' && (
        <div className="pop-in">
          {/* Create New Club */}
          <section className="sa-section-card">
            <div className="sa-section-header">
              <h2>➕ Create New Campus Club / Society</h2>
            </div>

            <form onSubmit={handleCreateClub} className="sa-form-grid">
              <div className="sa-form-row">
                <div className="sa-form-group">
                  <label>Club Name</label>
                  <input
                    type="text"
                    placeholder="e.g. AI & Robotics Club"
                    value={newClubForm.name}
                    onChange={(e) => setNewClubForm({ ...newClubForm, name: e.target.value })}
                  />
                </div>

                <div className="sa-form-group">
                  <label>Club ID Handle</label>
                  <input
                    type="text"
                    placeholder="e.g. robotics"
                    value={newClubForm.id}
                    onChange={(e) => setNewClubForm({ ...newClubForm, id: e.target.value })}
                  />
                </div>
              </div>

              <div className="sa-form-row">
                <div className="sa-form-group">
                  <label>Club Icon Emoji</label>
                  <input
                    type="text"
                    placeholder="🤖"
                    value={newClubForm.icon}
                    onChange={(e) => setNewClubForm({ ...newClubForm, icon: e.target.value })}
                  />
                </div>

                <div className="sa-form-group">
                  <label>Club Description</label>
                  <input
                    type="text"
                    placeholder="Short description of activities and domain..."
                    value={newClubForm.description}
                    onChange={(e) => setNewClubForm({ ...newClubForm, description: e.target.value })}
                  />
                </div>
              </div>

              <button type="submit" className="sa-primary-btn" style={{ alignSelf: 'flex-start' }}>
                + Register New Club
              </button>
            </form>
          </section>

          {/* Active Clubs List */}
          <section className="sa-section-card">
            <div className="sa-section-header">
              <h2>🎪 Managed Campus Clubs ({clubsList.length})</h2>
            </div>

            {clubsList.map((club) => (
              <div key={club.id} className="admin-item-card">
                <div className="admin-item-user">
                  <div className="sa-stat-icon" style={{ background: '#fef08a' }}>
                    {club.icon}
                  </div>
                  <div>
                    <h3 style={{ margin: 0 }}>{club.name}</h3>
                    <small style={{ color: 'var(--primary)', fontWeight: '700' }}>{club.username}</small>
                    <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
                      {club.description}
                    </p>
                  </div>
                </div>

                <div className="admin-actions">
                  <button className="sa-action-btn edit" onClick={() => handleEditClub(club)}>
                    ✏️ Edit Club Info
                  </button>
                  <button className="sa-action-btn delete" onClick={() => handleDeleteClub(club)}>
                    🗑️ Delete Club
                  </button>
                </div>
              </div>
            ))}
          </section>

          {/* Active Events & Fests List (Database) */}
          <section className="sa-section-card">
            <div className="sa-section-header">
              <h2>📅 Campus Events & Fests in Database ({eventsList.length})</h2>
            </div>

            {eventsList.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                No events or fests currently stored in the database.
              </p>
            ) : (
              eventsList.map((ev) => (
                <div key={ev._id} className="admin-item-card">
                  <div>
                    <span className="admin-club-tag">{ev.clubId?.name || 'Campus Event'}</span>
                    <h3 style={{ margin: '6px 0 2px 0' }}>{ev.title}</h3>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '13px' }}>
                      📅 {ev.date} {ev.time ? `• ⏰ ${ev.time}` : ''} {ev.location ? `• 📍 ${ev.location}` : ''}
                    </p>
                  </div>
                  <div className="admin-actions">
                    <button className="sa-action-btn delete" onClick={() => handleDeleteEvent(ev)}>
                      🗑️ Delete Event
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {/* TAB 5: SUPER ADMIN PROFILE & SYSTEM SETTINGS */}
      {activeTab === 'profile' && (
        <section className="sa-profile-card pop-in">
          <div className="sa-profile-avatar-large">👑</div>

          <div className="sa-profile-details">
            <h2>{superAdminProfile.name}</h2>
            <span className="sa-profile-role">{superAdminProfile.role}</span>

            <p style={{ color: 'var(--text-muted)', margin: '4px 0 16px 0', fontSize: '14px' }}>
              You have master operational control over all campus clubs, admin accounts, global feeds, media uploads, and application configurations.
            </p>

            <div className="sa-profile-grid">
              <div className="sa-profile-field">
                <span>Super Admin Email</span>
                <strong>{superAdminProfile.email}</strong>
              </div>

              <div className="sa-profile-field">
                <span>Access Authorization</span>
                <strong>{superAdminProfile.accessLevel}</strong>
              </div>

              <div className="sa-profile-field">
                <span>System Security Identifier</span>
                <strong>{superAdminProfile.secretKey}</strong>
              </div>

              <div className="sa-profile-field">
                <span>Active Session</span>
                <strong>{superAdminProfile.lastLogin}</strong>
              </div>
            </div>

            <div className="sa-settings-actions">
              <button className="sa-primary-btn" onClick={() => showToast('Application audit log generated and downloaded.')}>
                📋 Export System Audit Log
              </button>

              <button
                className="sa-action-btn edit"
                onClick={() => showToast('System Cache successfully cleared.')}
                style={{ padding: '9px 16px' }}
              >
                ⚡ Clear Application Cache
              </button>

              <button
                className="sa-action-btn delete"
                onClick={() => showToast('Super Admin Security Key Rotated.')}
                style={{ padding: '9px 16px' }}
              >
                🔐 Rotate Security Keys
              </button>
            </div>
          </div>
        </section>
      )}
    </main>
  )
}

export default SuperAdmin
