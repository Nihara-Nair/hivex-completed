import { useState, useEffect } from 'react'
import { isUserLoggedIn, getLoggedInStudent } from '../utils/auth'
import { postsApi, commentsApi, savedItemsApi, rsvpsApi } from '../services/api'
import LoginRequiredModal from './LoginRequiredModal'
import './PostCard.css'

function PostCard({
  id,
  author,
  authorSublabel = '',
  clubIcon = '',
  username,
  time,
  title = '',
  content,
  likes = 0,
  comments = 0,
  type,
  actionText,
  actionUrl,
  imageSrc,
  imageUrl,
  image,
  videoSrc,
  videoUrl,
  video,
  clubCategory = 'tech',
  eventDate = '',
  eventTime = '',
  eventLocation = '',
  isRegistrationClosed = false,
  isAlreadyRegistered = false,
  myRegistrationStatus = '',
  registrationsCount = 0,
  canManage = false,
  onRegister,
  onPostUpdated,
  onPostDeleted,
  isLiked = false
}) {
  const postKey = `${author}-${content}`
  const isMongoId = typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id)
  const currentStudent = getLoggedInStudent()
  const currentUserId = currentStudent?._id || currentStudent?.id
  const isSuperAdmin = currentStudent?.role === 'super-admin'

  // Auth gate modal state
  const [authModal, setAuthModal] = useState({
    isOpen: false,
    actionName: ''
  })

  const [menuOpen, setMenuOpen] = useState(false)
  const [managingPost, setManagingPost] = useState(false)
  const [localClosedOverride, setLocalClosedOverride] = useState(null)

  const [liked, setLiked] = useState(() => {
    if (isLiked) return true
    const savedLikes = JSON.parse(
      localStorage.getItem('hivex-liked-posts') || '[]'
    )
    return savedLikes.includes(id || postKey)
  })

  const [likesCount, setLikesCount] = useState(() => likes)

  const [showComments, setShowComments] = useState(false)
  const [commentsLoaded, setCommentsLoaded] = useState(!isMongoId)

  const [commentList, setCommentList] = useState(() => {
    if (isMongoId) return []
    const savedComments = JSON.parse(
      localStorage.getItem('hivex-comments') || '{}'
    )
    if (savedComments[id || postKey]) {
      return savedComments[id || postKey]
    }
    return [
      { user: 'Sam_P', text: 'Super excited for this!' },
      { user: 'Mia_K', text: 'Looking forward to participating!' }
    ]
  })

  const [newComment, setNewComment] = useState('')

  const [saved, setSaved] = useState(() => {
    const savedPosts = JSON.parse(
      localStorage.getItem('hivex-saved-posts') || '[]'
    )
    return savedPosts.some((post) => post.id === (id || postKey))
  })

  // RSVP for events
  const [rsvpStatus, setRsvpStatus] = useState(() => {
    if (type !== 'event') return ''
    const savedRsvps = JSON.parse(
      localStorage.getItem('hivex-event-rsvps') || '{}'
    )
    const savedRsvp = savedRsvps[id || postKey]
    if (typeof savedRsvp === 'string') return savedRsvp
    return savedRsvp?.status || ''
  })

  // Check whether event is already added to calendar
  const [eventSaved, setEventSaved] = useState(() => {
    if (type !== 'event') return false
    const savedEvents = JSON.parse(
      localStorage.getItem('hivex-calendar-events') || '[]'
    )
    return savedEvents.some(
      (event) => event.author === author && event.content === content
    )
  })

  // Fetch comments from backend when comments section opens
  useEffect(() => {
    if (showComments && isMongoId) {
      commentsApi.getByPost(id)
        .then((data) => {
          if (Array.isArray(data)) {
            setCommentList(
              data.map((c) => ({
                id: c._id,
                user: c.userId?.name || 'Student',
                text: c.content,
                userId: c.userId?._id
              }))
            )
            setCommentsLoaded(true)
          }
        })
        .catch((err) => {
          console.error('Failed to load comments from backend:', err)
        })
    }
  }, [showComments, id, isMongoId])

  // Check if registrations are marked closed in DB or localStorage
  const checkIsClosed = () => {
    if (localClosedOverride !== null) return localClosedOverride
    if (isRegistrationClosed) return true
    try {
      const closedList = JSON.parse(
        localStorage.getItem('hivex-closed-events') || '[]'
      )
      return (
        closedList.includes(id) ||
        closedList.includes(postKey) ||
        closedList.includes(content) ||
        (title && closedList.includes(title))
      )
    } catch {
      return false
    }
  }

  const isClosed = checkIsClosed()

  const handleToggleClose = async () => {
    if (!isMongoId || managingPost) return
    try {
      setManagingPost(true)
      const res = await postsApi.toggleClose(id)
      const nextClosed = Boolean(res?.isClosed)
      setLocalClosedOverride(nextClosed)
      setMenuOpen(false)
      if (onPostUpdated) onPostUpdated(id, { isClosed: nextClosed })
    } catch (err) {
      alert(err?.message || 'Failed to update registration status.')
    } finally {
      setManagingPost(false)
    }
  }

  const handleDeletePost = async () => {
    if (!isMongoId || managingPost) return
    if (!window.confirm('Delete this post permanently?')) return
    try {
      setManagingPost(true)
      await postsApi.delete(id)
      setMenuOpen(false)
      if (onPostDeleted) onPostDeleted(id)
      window.dispatchEvent(new Event('hivex-post-created'))
    } catch (err) {
      alert(err?.message || 'Failed to delete post.')
    } finally {
      setManagingPost(false)
    }
  }

  // Like with Auth Check
  const handleLike = async () => {
    if (!isUserLoggedIn()) {
      setAuthModal({
        isOpen: true,
        actionName: 'like and support campus posts'
      })
      return
    }

    if (isMongoId) {
      try {
        const res = await postsApi.toggleLike(id)
        setLiked(res.liked)
        setLikesCount(res.likesCount)
        return
      } catch (err) {
        console.error('Failed to toggle like via backend:', err)
      }
    }

    // Fallback to local state
    const savedLikes = JSON.parse(
      localStorage.getItem('hivex-liked-posts') || '[]'
    )

    if (liked) {
      const updatedLikes = savedLikes.filter((item) => item !== postKey && item !== id)
      localStorage.setItem('hivex-liked-posts', JSON.stringify(updatedLikes))
      setLikesCount((prev) => Math.max(0, prev - 1))
      setLiked(false)
    } else {
      if (!savedLikes.includes(postKey)) {
        savedLikes.push(postKey)
      }
      localStorage.setItem('hivex-liked-posts', JSON.stringify(savedLikes))
      setLikesCount((prev) => prev + 1)
      setLiked(true)
    }
  }

  // Comment with Auth Check
  const handleAddComment = async (e) => {
    e.preventDefault()
    if (!isUserLoggedIn()) {
      setAuthModal({
        isOpen: true,
        actionName: 'post comments on campus updates'
      })
      return
    }

    if (!newComment.trim()) return

    if (isMongoId) {
      try {
        const res = await commentsApi.add(id, newComment.trim())
        const created = res.comment
        setCommentList((prev) => [
          ...prev,
          {
            id: created._id,
            user: created.userId?.name || currentStudent?.name || 'You',
            text: created.content,
            userId: created.userId?._id || currentStudent?.id
          }
        ])
        setNewComment('')
        return
      } catch (err) {
        console.error('Failed to post comment via backend:', err)
      }
    }

    // Fallback to local storage
    const savedComments = JSON.parse(
      localStorage.getItem('hivex-comments') || '{}'
    )

    const newCommentObject = {
      user: currentStudent?.name || 'You',
      text: newComment.trim()
    }

    const updatedComments = [...commentList, newCommentObject]
    savedComments[id || postKey] = updatedComments
    localStorage.setItem('hivex-comments', JSON.stringify(savedComments))
    setCommentList(updatedComments)
    setNewComment('')
  }

  // Super Admin delete comment
  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) return

    try {
      await commentsApi.delete(commentId)
      setCommentList((prev) => prev.filter((c) => c.id !== commentId))
    } catch (err) {
      alert(err.message || 'Failed to delete comment')
    }
  }

  // Share
  const handleShare = async () => {
    const shareData = {
      title: `${author} on HiveX`,
      text: content,
      url: window.location.href
    }

    try {
      if (navigator.share) {
        await navigator.share(shareData)
      } else {
        await navigator.clipboard.writeText(window.location.href)
        alert('✨ Post link copied to clipboard!')
      }
    } catch (err) {
      console.log('Share cancelled:', err)
    }
  }

  // Save with Auth Check
  const handleSave = async () => {
    if (!isUserLoggedIn()) {
      setAuthModal({
        isOpen: true,
        actionName: 'bookmark and save posts to your profile'
      })
      return
    }

    if (isMongoId) {
      try {
        if (saved) {
          const mySaved = await savedItemsApi.getMy()
          const item = mySaved.find((s) => s.item?._id === id || s._id === id)
          if (item) {
            await savedItemsApi.remove(item._id)
          }
          setSaved(false)
        } else {
          await savedItemsApi.save(type === 'event' ? 'event' : 'post', id)
          setSaved(true)
          alert('⭐ Saved to your HiveX collection!')
        }
        return
      } catch (err) {
        console.error('Failed to save/unsave via backend:', err)
      }
    }

    // Fallback to local storage
    const savedPosts = JSON.parse(
      localStorage.getItem('hivex-saved-posts') || '[]'
    )

    if (saved) {
      const updatedPosts = savedPosts.filter((post) => post.id !== (id || postKey))
      localStorage.setItem('hivex-saved-posts', JSON.stringify(updatedPosts))
      setSaved(false)
      return
    }

    const newSavedPost = {
      id: id || postKey,
      author,
      username,
      content,
      type: type || 'announcement'
    }

    const updatedPosts = [...savedPosts, newSavedPost]
    localStorage.setItem('hivex-saved-posts', JSON.stringify(updatedPosts))
    setSaved(true)
    alert('⭐ Saved to your HiveX collection!')
  }

  // RSVP with Auth Check
  const handleRSVP = async (status) => {
    if (!isUserLoggedIn()) {
      setAuthModal({
        isOpen: true,
        actionName: 'RSVP to campus events'
      })
      return
    }

    if (isMongoId) {
      try {
        await rsvpsApi.setRSVP(id, status)
        setRsvpStatus(rsvpStatus === status ? '' : status)
        return
      } catch (err) {
        console.error('Failed to RSVP via backend:', err)
      }
    }

    // Fallback to local storage
    const savedRsvps = JSON.parse(
      localStorage.getItem('hivex-event-rsvps') || '{}'
    )

    const key = id || postKey
    if (rsvpStatus === status) {
      delete savedRsvps[key]
      setRsvpStatus('')
    } else {
      savedRsvps[key] = {
        status,
        author,
        username,
        content,
        date: eventDate || 'TBA',
        time: eventTime || 'Time to be announced',
        location: eventLocation || 'Location to be announced'
      }
      setRsvpStatus(status)
    }

    localStorage.setItem('hivex-event-rsvps', JSON.stringify(savedRsvps))
  }

  // Add event to Calendar with Auth Check
  const handleAddToCalendar = async () => {
    if (!isUserLoggedIn()) {
      setAuthModal({
        isOpen: true,
        actionName: 'add events to your student schedule'
      })
      return
    }

      if (isMongoId) {
        try {
          await savedItemsApi.save('event', id)
          setEventSaved(true)
          alert('📅 Event added to your HiveX calendar!')
          return
        } catch {
          // If already saved or other error, fallback to local storage
        }
      }

    const savedEvents = JSON.parse(
      localStorage.getItem('hivex-calendar-events') || '[]'
    )

    const alreadySaved = savedEvents.some(
      (event) => event.author === author && event.content === content
    )

    if (alreadySaved) return

    const newEvent = {
      id: id || `${author}-${content}`,
      author,
      username,
      content,
      date: eventDate || 'TBA',
      time: eventTime || 'Time to be announced',
      location: eventLocation || 'Location to be announced',
      type: 'event'
    }

    const updatedEvents = [...savedEvents, newEvent]
    localStorage.setItem('hivex-calendar-events', JSON.stringify(updatedEvents))
    setEventSaved(true)
    alert('📅 Event added to your HiveX calendar!')
  }

  // Handle Register / CTA Click with Auth Check & Full Slot Check
  const handleActionClick = () => {
    if (isAlreadyRegistered) {
      alert(`✅ You have already registered for this (${myRegistrationStatus || 'pending'} review). Check Profile → My Registrations for updates.`)
      return
    }

    if (isClosed) {
      alert(`⚠️ Registrations for this event are currently full / closed by the ${author} administration.`)
      return
    }

    if (!isUserLoggedIn()) {
      setAuthModal({
        isOpen: true,
        actionName: actionText?.toLowerCase() || 'register and participate'
      })
      return
    }

    if (onRegister) {
      onRegister()
    } else if (actionUrl && actionUrl !== '#') {
      window.open(actionUrl, '_blank', 'noopener,noreferrer')
    }
  }

  const finalVideo = videoSrc || videoUrl || video
  const finalImage = imageSrc || imageUrl || image
  const displayCommentCount = commentsLoaded ? commentList.length : comments

  return (
    <article className="post-card fade-in">
      {/* AUTH GATE MODAL */}
      <LoginRequiredModal
        isOpen={authModal.isOpen}
        onClose={() => setAuthModal({ isOpen: false, actionName: '' })}
        actionName={authModal.actionName}
      />

      {/* Post Header */}
      <div className="post-header">
        <div className="author-section">
          <div className={`author-avatar-circle cat-${clubCategory}`}>
            <span>{clubIcon || author.charAt(0)}</span>
          </div>

          <div className="author-info">
            <h3 className="club-name">{author}</h3>
            <span className="post-meta">
              {username} • {time}
              {authorSublabel ? ` • ${authorSublabel}` : ''}
            </span>
          </div>
        </div>

        <div className="post-options-wrap">
          <button
            type="button"
            className="more-options-btn"
            aria-label="More options"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="5" r="2.2" />
              <circle cx="12" cy="12" r="2.2" />
              <circle cx="12" cy="19" r="2.2" />
            </svg>
          </button>

          {menuOpen && (
            <div className="post-options-menu pop-in">
              {canManage && isMongoId && (actionText || type === 'volunteer' || type === 'event' || type === 'registration') && (
                <button
                  type="button"
                  onClick={handleToggleClose}
                  disabled={managingPost}
                >
                  {isClosed ? '🔓 Reopen Registrations' : '🔒 Close Registrations'}
                </button>
              )}
              {canManage && isMongoId && (
                <button
                  type="button"
                  className="danger"
                  onClick={handleDeletePost}
                  disabled={managingPost}
                >
                  🗑️ Delete Post
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  handleShare()
                }}
              >
                🔗 Share Post
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  handleSave()
                }}
              >
                {saved ? '☆ Remove Bookmark' : '⭐ Save Post'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Post Type Badge */}
      {type && (
        <div className="post-type-badge-container">
          <span className={`post-type-chip ${type}`}>
            {type === 'announcement' && '📢 Announcement'}
            {type === 'volunteer' && '🤝 Volunteer Registration'}
            {type === 'registration' && '📝 Registration Open'}
            {type === 'event' && '📅 Upcoming Event'}
            {type === 'general' && '💬 Campus Post'}
            {type === 'information' && 'ℹ️ Info'}
          </span>
          {isClosed && (
            <span className="post-closed-badge">
              🔒 Registrations Closed
            </span>
          )}
          {registrationsCount > 0 && (
            <span className="post-reg-count-pill">
              👥 {registrationsCount} Registered
            </span>
          )}
        </div>
      )}

      {/* Post Content */}
      <div className="post-text-body">
        {title && <h4 className="post-card-title">{title}</h4>}
        <p className="post-card-description">{content}</p>
      </div>

      {/* Schedule / Venue Metadata Strip */}
      {(eventDate || eventTime || eventLocation) && (
        <div className="post-schedule-strip">
          {eventDate && <span>📅 {eventDate}</span>}
          {eventTime && <span>⏰ {eventTime}</span>}
          {eventLocation && <span>📍 {eventLocation}</span>}
        </div>
      )}

      {/* Action Button */}
      {actionText && (
        <div className="post-call-to-action">
          {isAlreadyRegistered ? (
            <button
              className="cta-link-button registered-btn"
              onClick={handleActionClick}
              title="You have already submitted a registration"
            >
              ✅ Registered ({myRegistrationStatus || 'Pending'})
            </button>
          ) : isClosed ? (
            <button
              className="cta-link-button closed-btn"
              onClick={handleActionClick}
              title="Registrations are full or closed"
            >
              🚫 Registrations Full / Closed
            </button>
          ) : (
            <button
              className="cta-link-button"
              onClick={handleActionClick}
            >
              {actionText.toLowerCase().includes('volunteer')
                ? '🤝'
                : actionText.toLowerCase().includes('ticket')
                ? '🎟️'
                : actionText.toLowerCase().includes('team')
                ? '👥'
                : '⚡'}{' '}
              {actionText} ➔
            </button>
          )}
        </div>
      )}

      {/* Media: Image or Video (only shown when attached) */}
      {(finalVideo || finalImage) && (
        <div className="post-media-frame">
          {(() => {
            if (finalVideo) {
              const ytMatch = finalVideo.match(
                /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
              )
              if (ytMatch) {
                return (
                  <iframe
                    className="post-video-iframe"
                    src={`https://www.youtube.com/embed/${ytMatch[1]}`}
                    title={`${author} video`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                )
              }
              return (
                <video
                  src={finalVideo}
                  controls
                  className="post-video-content"
                  preload="metadata"
                >
                  Your browser does not support the video tag.
                </video>
              )
            }

            return (
              <img
                src={finalImage}
                alt={`${author} post visual`}
                className="post-image-content"
              />
            )
          })()}
        </div>
      )}

      {/* RSVP */}
      {type === 'event' && (
        <div className="event-rsvp-section">
          <span className="rsvp-label">Are you attending?</span>
          <div className="rsvp-buttons">
            <button
              className={`rsvp-btn ${rsvpStatus === 'going' ? 'selected' : ''}`}
              onClick={() => handleRSVP('going')}
            >
              ✅ Going
            </button>
            <button
              className={`rsvp-btn ${rsvpStatus === 'interested' ? 'selected' : ''}`}
              onClick={() => handleRSVP('interested')}
            >
              ⭐ Interested
            </button>
            <button
              className={`rsvp-btn ${rsvpStatus === 'not-going' ? 'selected' : ''}`}
              onClick={() => handleRSVP('not-going')}
            >
              ❌ Not Going
            </button>
          </div>
        </div>
      )}

      {/* Bottom Actions */}
      <div className="post-action-bar">
        {/* Like */}
        <button
          className={`action-btn heart-btn ${liked ? 'liked' : ''}`}
          onClick={handleLike}
          title="Like Post"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill={liked ? '#EF4444' : 'none'}
            stroke={liked ? '#EF4444' : 'currentColor'}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
          <span className="action-count">{likesCount}</span>
        </button>

        {/* Comments */}
        <button
          className={`action-btn comment-btn ${showComments ? 'active' : ''}`}
          onClick={() => setShowComments(!showComments)}
          title="Comments"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
          <span className="action-count">{displayCommentCount}</span>
        </button>

        {/* Share */}
        <button
          className="action-btn share-btn"
          onClick={handleShare}
          title="Share Post"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        </button>

        {/* Save */}
        <button
          className={`action-btn save-btn ${saved ? 'saved' : ''}`}
          onClick={handleSave}
          title={saved ? 'Remove from Saved' : 'Save Post'}
        >
          {saved ? '⭐' : '☆'}
        </button>

        {/* Calendar */}
        {type === 'event' && (
          <button
            className="action-btn calendar-btn"
            onClick={handleAddToCalendar}
            title={eventSaved ? 'Event already added' : 'Add to Calendar'}
          >
            {eventSaved ? '✓' : '📅'}
          </button>
        )}
      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="comments-expand-section fade-in">
          <div className="existing-comments">
            {commentList.map((c, i) => (
              <div key={c.id || i} className="single-comment" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span className="comment-user">{c.user}: </span>
                  <span className="comment-text">{c.text}</span>
                </div>
                {(isSuperAdmin || (currentUserId && c.userId === currentUserId)) && c.id && isMongoId && (
                  <button
                    type="button"
                    onClick={() => handleDeleteComment(c.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#ef4444',
                      fontSize: '11px',
                      cursor: 'pointer',
                      marginLeft: '8px'
                    }}
                    title="Delete Comment"
                  >
                    🗑️
                  </button>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleAddComment} className="comment-input-form">
            <input
              type="text"
              placeholder={isUserLoggedIn() ? 'Add a campus comment...' : 'Login to write a comment...'}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
            />
            <button type="submit" className="post-comment-btn">
              Post
            </button>
          </form>
        </div>
      )}
    </article>
  )
}

export default PostCard