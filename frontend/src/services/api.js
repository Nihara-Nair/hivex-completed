// Centralized API Service for HiveX
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

export const getToken = () => {
  try {
    return localStorage.getItem('hivex-token') || ''
  } catch {
    return ''
  }
}

export const setToken = (token) => {
  try {
    if (token) {
      localStorage.setItem('hivex-token', token)
    } else {
      localStorage.removeItem('hivex-token')
    }
  } catch (err) {
    console.error('Failed to set token:', err)
  }
}

export const removeToken = () => {
  try {
    localStorage.removeItem('hivex-token')
  } catch (err) {
    console.error('Failed to remove token:', err)
  }
}

export const getAuthHeaders = () => {
  const token = getToken()
  const headers = {
    'Content-Type': 'application/json'
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  return headers
}

export const apiFetch = async (endpoint, options = {}) => {
  const url = `${API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`
  const headers = {
    ...getAuthHeaders(),
    ...(options.headers || {})
  }

  const config = {
    ...options,
    headers
  }

  if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
    config.body = JSON.stringify(config.body)
  }

  try {
    const res = await fetch(url, config)

    // Handle session expired / unauthorized
    if (res.status === 401) {
      // Don't auto logout on login endpoint failure
      if (!endpoint.includes('/auth/login')) {
        removeToken()
        localStorage.removeItem('hivex-authenticated')
        localStorage.removeItem('hivex-current-student')
        window.dispatchEvent(new Event('hivex-auth-change'))
      }
    }

    let data = null
    const contentType = res.headers.get('content-type')
    if (contentType && contentType.includes('application/json')) {
      data = await res.json()
    } else {
      const text = await res.text()
      data = { message: text }
    }

    if (!res.ok) {
      const errorMsg = data?.message || `Request failed with status ${res.status}`
      const error = new Error(errorMsg)
      error.status = res.status
      error.data = data
      throw error
    }

    return data
  } catch (err) {
    throw err
  }
}

// ==========================================
// 1. Auth API
// ==========================================
export const authApi = {
  login: (credentials) => apiFetch('/auth/login', { method: 'POST', body: credentials }),
  register: (userData) => apiFetch('/auth/register', { method: 'POST', body: userData }),
  getMe: () => apiFetch('/auth/me')
}

// ==========================================
// 2. Users API
// ==========================================
export const usersApi = {
  getProfile: () => apiFetch('/users/profile'),
  updateProfile: (data) => apiFetch('/users/profile', { method: 'PUT', body: data }),
  changePassword: (passwords) => apiFetch('/users/change-password', { method: 'PUT', body: passwords })
}

// ==========================================
// 3. Clubs API
// ==========================================
export const clubsApi = {
  getAll: () => apiFetch('/clubs'),
  getById: (id) => apiFetch(`/clubs/${id}`),
  getMyClubs: () => apiFetch('/clubs/my'),
  getMyJoinRequests: () => apiFetch('/clubs/join-requests/my'),
  getJoinRequests: (clubId) => apiFetch(`/clubs/${clubId}/join-requests`),
  respondToJoinRequest: (requestId, status) =>
    apiFetch(`/clubs/join-requests/${requestId}`, { method: 'PUT', body: { status } }),
  removeMember: (clubId, userId) =>
    apiFetch(`/clubs/${clubId}/members/${userId}`, { method: 'DELETE' }),
  join: (clubId, message = '') =>
    apiFetch(`/clubs/${clubId}/join`, { method: 'POST', body: { message } }),
  leave: (clubId) => apiFetch(`/clubs/${clubId}/leave`, { method: 'DELETE' }),
  create: (data) => apiFetch('/clubs', { method: 'POST', body: data }),
  update: (id, data) => apiFetch(`/clubs/${id}`, { method: 'PUT', body: data }),
  delete: (id) => apiFetch(`/clubs/${id}`, { method: 'DELETE' }),
  assignAdmin: (clubId, adminId) => apiFetch(`/clubs/${clubId}/assign-admin`, { method: 'POST', body: { adminId } }),
  removeAdmin: (clubId) => apiFetch(`/clubs/${clubId}/remove-admin`, { method: 'DELETE' })
}

// ==========================================
// 4. Posts API
// ==========================================
export const postsApi = {
  getAll: () => apiFetch('/posts'),
  getByClub: (clubId) => apiFetch(`/posts/club/${clubId}`),
  create: (data) => apiFetch('/posts', { method: 'POST', body: data }),
  toggleLike: (postId) => apiFetch(`/posts/${postId}/like`, { method: 'POST' }),
  toggleClose: (postId) => apiFetch(`/posts/${postId}/toggle-close`, { method: 'PATCH' }),
  delete: (postId) => apiFetch(`/posts/${postId}`, { method: 'DELETE' })
}

// ==========================================
// 5. Comments API
// ==========================================
export const commentsApi = {
  getByPost: (postId) => apiFetch(`/comments/${postId}`),
  add: (postId, content) => apiFetch(`/comments/${postId}`, { method: 'POST', body: { content } }),
  delete: (commentId) => apiFetch(`/comments/${commentId}`, { method: 'DELETE' })
}

// ==========================================
// 6. Events API
// ==========================================
export const eventsApi = {
  getAll: () => apiFetch('/events'),
  getByClub: (clubId) => apiFetch(`/events/club/${clubId}`),
  create: (data) => apiFetch('/events', { method: 'POST', body: data }),
  update: (eventId, data) => apiFetch(`/events/${eventId}`, { method: 'PUT', body: data }),
  delete: (eventId) => apiFetch(`/events/${eventId}`, { method: 'DELETE' })
}

// ==========================================
// 7. Registrations API
// ==========================================
export const registrationsApi = {
  register: (eventId, data) => apiFetch(`/registrations/${eventId}`, { method: 'POST', body: data }),
  registerForPost: (postId, data) => apiFetch(`/registrations/post/${postId}`, { method: 'POST', body: data }),
  getMy: () => apiFetch('/registrations/my'),
  getByEvent: (eventId) => apiFetch(`/registrations/event/${eventId}`),
  getByPost: (postId) => apiFetch(`/registrations/post/${postId}`),
  getByClub: (clubId) => apiFetch(`/registrations/club/${clubId}`),
  getAll: () => apiFetch('/registrations/all'),
  updateStatus: (registrationId, status) => apiFetch(`/registrations/${registrationId}/status`, { method: 'PUT', body: { status } })
}

// ==========================================
// 8. RSVPs API
// ==========================================
export const rsvpsApi = {
  setRSVP: (eventId, status) => apiFetch(`/rsvps/${eventId}`, { method: 'POST', body: { status } }),
  getMy: () => apiFetch('/rsvps/my'),
  getByEvent: (eventId) => apiFetch(`/rsvps/event/${eventId}`)
}

// ==========================================
// 9. Saved Items API
// ==========================================
export const savedItemsApi = {
  save: (itemType, itemId) => apiFetch('/saved-items', { method: 'POST', body: { itemType, itemId } }),
  getMy: () => apiFetch('/saved-items/my'),
  remove: (id) => apiFetch(`/saved-items/${id}`, { method: 'DELETE' })
}

// ==========================================
// 10. Lost & Found API
// ==========================================
export const lostFoundApi = {
  getAll: (query = '') => apiFetch(`/lost-found${query ? `?${query}` : ''}`),
  getById: (id) => apiFetch(`/lost-found/${id}`),
  create: (data) => apiFetch('/lost-found', { method: 'POST', body: data }),
  markReturned: (id) => apiFetch(`/lost-found/${id}/returned`, { method: 'PUT' }),
  delete: (id) => apiFetch(`/lost-found/${id}`, { method: 'DELETE' }),
  sendMessage: (itemId, message) => apiFetch(`/lost-found-messages/${itemId}`, { method: 'POST', body: { message } }),
  getMessages: (itemId) => apiFetch(`/lost-found-messages/${itemId}`)
}

// ==========================================
// 11. Wellness API
// ==========================================
export const wellnessApi = {
  createOrUpdate: (data) => apiFetch('/wellness', { method: 'POST', body: data }),
  getMy: () => apiFetch('/wellness/my'),
  getByDate: (date) => apiFetch(`/wellness/date/${date}`)
}

// ==========================================
// 12. Queries API
// ==========================================
export const queriesApi = {
  create: (clubId, question) => apiFetch(`/queries/club/${clubId}`, { method: 'POST', body: { question } }),
  getMy: () => apiFetch('/queries/my'),
  getByClub: (clubId) => apiFetch(`/queries/club/${clubId}`),
  reply: (queryId, reply) => apiFetch(`/queries/${queryId}/reply`, { method: 'PUT', body: { reply } })
}

// ==========================================
// 13. Notifications API
// ==========================================
export const notificationsApi = {
  getMy: () => apiFetch('/notifications/my'),
  getUnreadCount: () => apiFetch('/notifications/unread-count'),
  markAsRead: (id) => apiFetch(`/notifications/${id}/read`, { method: 'PUT' }),
  markAllAsRead: () => apiFetch('/notifications/read-all', { method: 'PUT' })
}

// ==========================================
// 14. Admin API
// ==========================================
export const adminApi = {
  getUsers: () => apiFetch('/admin/users'),
  getClubsWithAdmins: () => apiFetch('/admin/clubs'),
  getDashboardStats: () => apiFetch('/admin/dashboard'),
  updateUserRole: (userId, role) => apiFetch(`/admin/users/${userId}/role`, { method: 'PUT', body: { role } }),
  deleteUser: (userId) => apiFetch(`/admin/users/${userId}`, { method: 'DELETE' })
}
