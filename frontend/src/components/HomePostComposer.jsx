import { useState } from 'react'
import { postsApi, eventsApi } from '../services/api'
import './HomePostComposer.css'

const compressImageFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the selected image.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => resolve(reader.result)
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
        resolve(canvas.toDataURL('image/jpeg', 0.82))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })

const INITIAL_FORM = {
  targetClubId: '',
  category: 'general',
  simpleSubType: 'general',
  eventRegType: 'single',
  title: '',
  content: '',
  eventDate: '',
  eventTime: '',
  eventLocation: '',
  capacity: '',
  actionText: '',
  imageUrl: '',
  videoUrl: ''
}

function HomePostComposer({
  currentUser,
  backendClubs = [],
  clubsLoaded = false,
  assignedClub = null,
  onPostCreated
}) {
  const isSuperAdmin = currentUser?.role === 'super-admin'
  const isClubAdmin = currentUser?.role === 'club-admin'

  const [isExpanded, setIsExpanded] = useState(false)
  const [postMode, setPostMode] = useState('simple') // 'simple' | 'volunteer' | 'event'
  const [showMediaPanel, setShowMediaPanel] = useState('') // '' | 'image' | 'video'
  const [form, setForm] = useState(INITIAL_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  if (!isSuperAdmin && !isClubAdmin) {
    return null
  }

  const openComposer = (mode) => {
    setPostMode(mode)
    setIsExpanded(true)
    setErrorMsg('')
    setSuccessMsg('')
  }

  const resetComposer = () => {
    setForm(INITIAL_FORM)
    setShowMediaPanel('')
    setErrorMsg('')
    setIsExpanded(false)
  }

  const handleImagePick = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Image must be smaller than 10 MB.')
      return
    }
    try {
      const dataUrl = await compressImageFile(file)
      setForm((prev) => ({ ...prev, imageUrl: dataUrl }))
      setErrorMsg('')
    } catch (err) {
      setErrorMsg(err.message || 'Could not process image.')
    }
  }

  const handleVideoPick = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('video/')) {
      setErrorMsg('Please select a valid video file.')
      return
    }
    if (file.size > 6 * 1024 * 1024) {
      setErrorMsg('Video file must be <= 6 MB, or paste a YouTube / MP4 link instead.')
      e.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onerror = () => setErrorMsg('Could not read the selected video.')
    reader.onload = () => {
      setForm((prev) => ({ ...prev, videoUrl: reader.result }))
      setErrorMsg('')
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    if (isClubAdmin && !assignedClub?._id) {
      setErrorMsg('No club is assigned to your account yet. Ask a Super Admin to assign your club first.')
      return
    }

    const cleanTitle = form.title.trim()
    const cleanContent = form.content.trim()

    if ((postMode === 'volunteer' || postMode === 'event') && !cleanTitle) {
      setErrorMsg(
        postMode === 'volunteer'
          ? 'Please enter a title for the volunteer registration post.'
          : 'Please enter a title for the event post.'
      )
      return
    }

    if (!cleanContent) {
      setErrorMsg('Please write your post content before publishing.')
      return
    }

    const resolvedClubId = isClubAdmin
      ? assignedClub?._id
      : form.targetClubId || null

    const targetClubObj = resolvedClubId
      ? backendClubs.find((c) => c._id === resolvedClubId) || assignedClub
      : null

    let postType = 'general'
    let registrationType = 'none'
    let actionText = ''

    if (postMode === 'simple') {
      postType = form.simpleSubType === 'announcement' ? 'announcement' : 'general'
      registrationType = 'none'
      actionText = ''
    } else if (postMode === 'volunteer') {
      postType = 'volunteer'
      registrationType = 'volunteer'
      actionText = form.actionText.trim() || 'Register as Volunteer'
    } else if (postMode === 'event') {
      postType = 'event'
      registrationType = form.eventRegType || 'single'
      if (registrationType === 'team') actionText = 'Register Team Now'
      else if (registrationType === 'ticket') actionText = 'Buy Ticket'
      else if (registrationType === 'single') actionText = 'Register Now'
      else actionText = ''
    }

    try {
      setSubmitting(true)
      const res = await postsApi.create({
        clubId: resolvedClubId,
        type: postType,
        category: targetClubObj?.category || form.category || 'general',
        title: cleanTitle,
        content: cleanContent,
        image: form.imageUrl.trim(),
        video: form.videoUrl.trim(),
        registrationType,
        actionText,
        actionUrl: registrationType !== 'none' ? '#' : '',
        eventDate: form.eventDate.trim(),
        eventTime: form.eventTime.trim(),
        eventLocation: form.eventLocation.trim(),
        capacity: Number(form.capacity) > 0 ? Number(form.capacity) : 0
      })

      if (postMode === 'event' && resolvedClubId) {
        eventsApi
          .create({
            clubId: resolvedClubId,
            title: cleanTitle,
            description: cleanContent,
            date: form.eventDate.trim() || 'TBA',
            time: form.eventTime.trim() || 'TBA',
            location: form.eventLocation.trim() || 'Campus',
            image: form.imageUrl.trim(),
            registrationRequired: registrationType !== 'none',
            capacity: Number(form.capacity) > 0 ? Number(form.capacity) : 0
          })
          .then(() => window.dispatchEvent(new Event('hivex-events-updated')))
          .catch(() => {})
      }

      if (onPostCreated && res?.post) {
        onPostCreated(res.post)
      }

      window.dispatchEvent(new Event('hivex-post-created'))
      setForm(INITIAL_FORM)
      setShowMediaPanel('')
      setIsExpanded(false)
      setSuccessMsg(
        postMode === 'volunteer'
          ? 'Volunteer registration post published to the campus homepage!'
          : 'Post published to the campus homepage!'
      )
      setTimeout(() => setSuccessMsg(''), 4000)
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to publish post. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const authorBadgeLabel = isSuperAdmin
    ? '👑 Super Admin'
    : assignedClub
    ? `${assignedClub.icon || '🛡️'} ${assignedClub.name} Admin`
    : '🛡️ Club Admin'

  return (
    <section className="home-composer-card" aria-label="Create Campus Post">
      {successMsg && (
        <div className="composer-feedback success" role="status">
          ✅ {successMsg}
        </div>
      )}

      {!isExpanded ? (
        <div className="composer-collapsed">
          <div className="composer-top-row">
            <div className={`composer-avatar ${isSuperAdmin ? 'super' : 'club'}`}>
              {isSuperAdmin ? '👑' : assignedClub?.icon || '🛡️'}
            </div>

            <button
              type="button"
              className="composer-prompt-btn"
              onClick={() => openComposer('simple')}
            >
              Share an update, announcement, or volunteer registration post...
            </button>
          </div>

          <div className="composer-quick-actions">
            <span className="composer-role-pill">{authorBadgeLabel}</span>

            <div className="composer-mode-triggers">
              <button
                type="button"
                className="composer-quick-btn simple"
                onClick={() => openComposer('simple')}
              >
                📝 Simple Post
              </button>
              <button
                type="button"
                className="composer-quick-btn volunteer"
                onClick={() => openComposer('volunteer')}
              >
                🤝 Volunteer Registration
              </button>
              <button
                type="button"
                className="composer-quick-btn event"
                onClick={() => openComposer('event')}
              >
                📅 Event Post
              </button>
            </div>
          </div>
        </div>
      ) : (
        <form className="composer-expanded-form" onSubmit={handleSubmit}>
          <div className="composer-form-header">
            <div className="composer-title-wrap">
              <span className="composer-role-pill">{authorBadgeLabel}</span>
              <h3>Create Post for Campus Homepage</h3>
            </div>
            <button
              type="button"
              className="composer-close-btn"
              onClick={resetComposer}
              aria-label="Close post composer"
            >
              ✕
            </button>
          </div>

          {/* Post Mode Switcher */}
          <div className="composer-type-tabs" role="tablist">
            <button
              type="button"
              className={`composer-type-tab ${postMode === 'simple' ? 'active' : ''}`}
              onClick={() => {
                setPostMode('simple')
                setErrorMsg('')
              }}
            >
              📝 Simple Post
            </button>
            <button
              type="button"
              className={`composer-type-tab volunteer-tab ${postMode === 'volunteer' ? 'active' : ''}`}
              onClick={() => {
                setPostMode('volunteer')
                setErrorMsg('')
              }}
            >
              🤝 Volunteer Registration
            </button>
            <button
              type="button"
              className={`composer-type-tab ${postMode === 'event' ? 'active' : ''}`}
              onClick={() => {
                setPostMode('event')
                setErrorMsg('')
              }}
            >
              📅 Event / Competition
            </button>
          </div>

          {postMode === 'volunteer' && (
            <div className="composer-info-callout">
              🤝 <strong>Volunteer Registration Mode:</strong> Every student will see a{' '}
              <em>&ldquo;{form.actionText.trim() || 'Register as Volunteer'}&rdquo;</em> button on this post and can submit their volunteer application directly.
            </div>
          )}

          {isClubAdmin && clubsLoaded && !assignedClub && (
            <div className="composer-feedback error">
              ⚠️ No club is assigned to your admin account yet. Ask a Super Admin to assign your club in the Super Admin Portal.
            </div>
          )}

          {/* Audience / Club Selector */}
          <div className="composer-grid-2">
            {isSuperAdmin ? (
              <>
                <div className="composer-field">
                  <label htmlFor="composer-target-club">Post As / Target Club</label>
                  <select
                    id="composer-target-club"
                    value={form.targetClubId}
                    onChange={(e) => setForm({ ...form, targetClubId: e.target.value })}
                  >
                    <option value="">🌟 All Campus (Super Admin Broadcast)</option>
                    {backendClubs.map((club) => (
                      <option key={club._id} value={club._id}>
                        {club.icon || '🎪'} {club.name}
                      </option>
                    ))}
                  </select>
                </div>

                {!form.targetClubId && (
                  <div className="composer-field">
                    <label htmlFor="composer-category">Feed Category Tag</label>
                    <select
                      id="composer-category"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      <option value="general">🔥 General / All Campus</option>
                      <option value="tech">💻 Tech & Code</option>
                      <option value="sport">⚽ Sports & Games</option>
                      <option value="culture">🎭 Drama & Fests</option>
                      <option value="social">👥 Social & Service</option>
                    </select>
                  </div>
                )}
              </>
            ) : (
              <div className="composer-field">
                <label>Posting For Club</label>
                <div className="composer-locked-club">
                  {assignedClub
                    ? `${assignedClub.icon || '🎪'} ${assignedClub.name}`
                    : 'Loading assigned club...'}
                </div>
              </div>
            )}

            {postMode === 'simple' && (
              <div className="composer-field">
                <label htmlFor="composer-simple-style">Post Style</label>
                <select
                  id="composer-simple-style"
                  value={form.simpleSubType}
                  onChange={(e) => setForm({ ...form, simpleSubType: e.target.value })}
                >
                  <option value="general">💬 Simple Post</option>
                  <option value="announcement">📢 Official Announcement</option>
                </select>
              </div>
            )}

            {postMode === 'event' && (
              <div className="composer-field">
                <label htmlFor="composer-event-reg">Student Registration Format</label>
                <select
                  id="composer-event-reg"
                  value={form.eventRegType}
                  onChange={(e) => setForm({ ...form, eventRegType: e.target.value })}
                >
                  <option value="single">👤 Individual (&ldquo;Register Now&rdquo;)</option>
                  <option value="team">👥 Team / Squad (&ldquo;Register Team Now&rdquo;)</option>
                  <option value="ticket">🎟️ Fest / Ticket Pass (&ldquo;Buy Ticket&rdquo;)</option>
                  <option value="none">ℹ️ Info Only (No Registration)</option>
                </select>
              </div>
            )}
          </div>

          {/* Title */}
          <div className="composer-field">
            <label htmlFor="composer-title">
              {postMode === 'simple'
                ? 'Title (Optional)'
                : postMode === 'volunteer'
                ? 'Volunteer Opportunity Title *'
                : 'Event / Post Title *'}
            </label>
            <input
              id="composer-title"
              type="text"
              placeholder={
                postMode === 'simple'
                  ? 'e.g. Important Campus Update or Club Meeting Today'
                  : postMode === 'volunteer'
                  ? 'e.g. Volunteers Needed for Annual Cultural Fest'
                  : 'e.g. Inter-Department Coding Hackathon 2026'
              }
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          {/* Content */}
          <div className="composer-field">
            <label htmlFor="composer-content">Post Message / Details *</label>
            <textarea
              id="composer-content"
              rows={3}
              placeholder={
                postMode === 'simple'
                  ? 'Write your message for students and admins...'
                  : postMode === 'volunteer'
                  ? 'Describe volunteer roles, eligibility, duties, and any certificates or perks...'
                  : 'Describe event guidelines, rules, and participation details...'
              }
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
            />
          </div>

          {/* Volunteer / Event Extra Details */}
          {(postMode === 'volunteer' || postMode === 'event') && (
            <div className="composer-extra-box">
              <div className="composer-grid-3">
                <div className="composer-field">
                  <label htmlFor="composer-date">Date (Optional)</label>
                  <input
                    id="composer-date"
                    type="text"
                    placeholder="e.g. DEC 18, 2026"
                    value={form.eventDate}
                    onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                  />
                </div>
                <div className="composer-field">
                  <label htmlFor="composer-time">Time (Optional)</label>
                  <input
                    id="composer-time"
                    type="text"
                    placeholder="e.g. 10:00 AM"
                    value={form.eventTime}
                    onChange={(e) => setForm({ ...form, eventTime: e.target.value })}
                  />
                </div>
                <div className="composer-field">
                  <label htmlFor="composer-location">Venue / Location (Optional)</label>
                  <input
                    id="composer-location"
                    type="text"
                    placeholder="e.g. Main Amphitheatre"
                    value={form.eventLocation}
                    onChange={(e) => setForm({ ...form, eventLocation: e.target.value })}
                  />
                </div>
              </div>

              <div className="composer-grid-2" style={{ marginTop: '10px' }}>
                <div className="composer-field">
                  <label htmlFor="composer-capacity">Max Slots (0 = Unlimited)</label>
                  <input
                    id="composer-capacity"
                    type="number"
                    min="0"
                    placeholder="0 (Unlimited)"
                    value={form.capacity}
                    onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  />
                </div>

                {postMode === 'volunteer' && (
                  <div className="composer-field">
                    <label htmlFor="composer-btn-text">Button Label</label>
                    <input
                      id="composer-btn-text"
                      type="text"
                      placeholder="Register as Volunteer"
                      value={form.actionText}
                      onChange={(e) => setForm({ ...form, actionText: e.target.value })}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Media Attach Toggles */}
          <div className="composer-media-toggles">
            <button
              type="button"
              className={`composer-media-toggle ${showMediaPanel === 'image' || form.imageUrl ? 'active' : ''}`}
              onClick={() => setShowMediaPanel((prev) => (prev === 'image' ? '' : 'image'))}
            >
              🖼️ {form.imageUrl ? 'Image Attached ✓' : 'Add Image'}
            </button>
            <button
              type="button"
              className={`composer-media-toggle ${showMediaPanel === 'video' || form.videoUrl ? 'active' : ''}`}
              onClick={() => setShowMediaPanel((prev) => (prev === 'video' ? '' : 'video'))}
            >
              🎬 {form.videoUrl ? 'Video Attached ✓' : 'Add Video'}
            </button>
          </div>

          {showMediaPanel === 'image' && (
            <div className="composer-media-panel">
              <div className="composer-grid-2">
                <div className="composer-field">
                  <label htmlFor="composer-image-file">Upload Image</label>
                  <input
                    id="composer-image-file"
                    type="file"
                    accept="image/*"
                    onChange={handleImagePick}
                  />
                </div>
                <div className="composer-field">
                  <label htmlFor="composer-image-url">Or Image URL</label>
                  <input
                    id="composer-image-url"
                    type="url"
                    placeholder="https://example.com/poster.jpg"
                    value={form.imageUrl.startsWith('data:') ? '' : form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  />
                </div>
              </div>
              {form.imageUrl && (
                <div className="composer-media-preview">
                  <img src={form.imageUrl} alt="Post attachment preview" />
                  <button
                    type="button"
                    className="composer-remove-media-btn"
                    onClick={() => setForm({ ...form, imageUrl: '' })}
                  >
                    Remove Image ✕
                  </button>
                </div>
              )}
            </div>
          )}

          {showMediaPanel === 'video' && (
            <div className="composer-media-panel">
              <div className="composer-grid-2">
                <div className="composer-field">
                  <label htmlFor="composer-video-file">Upload Short Video (≤ 6 MB)</label>
                  <input
                    id="composer-video-file"
                    type="file"
                    accept="video/*"
                    onChange={handleVideoPick}
                  />
                </div>
                <div className="composer-field">
                  <label htmlFor="composer-video-url">Or YouTube / MP4 Link</label>
                  <input
                    id="composer-video-url"
                    type="url"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={form.videoUrl.startsWith('data:') ? '' : form.videoUrl}
                    onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
                  />
                </div>
              </div>
              {form.videoUrl && (
                <div className="composer-media-preview">
                  <button
                    type="button"
                    className="composer-remove-media-btn"
                    onClick={() => setForm({ ...form, videoUrl: '' })}
                  >
                    Remove Video ✕
                  </button>
                </div>
              )}
            </div>
          )}

          {errorMsg && <div className="composer-feedback error">⚠️ {errorMsg}</div>}

          <div className="composer-form-footer">
            <button
              type="button"
              className="composer-cancel-btn"
              onClick={resetComposer}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="composer-submit-btn"
              disabled={submitting || (isClubAdmin && !assignedClub?._id)}
            >
              {submitting
                ? 'Publishing...'
                : postMode === 'volunteer'
                ? '🤝 Publish Volunteer Post'
                : '🚀 Publish to Homepage'}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}

export default HomePostComposer
