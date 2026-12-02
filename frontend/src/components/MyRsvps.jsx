import { useEffect, useState } from 'react'
import { rsvpsApi } from '../services/api'
import { isUserLoggedIn } from '../utils/auth'
import './MyRsvps.css'

function MyRsvps({
  isOpen,
  onClose
}) {
  const [rsvps, setRsvps] = useState([])

  useEffect(() => {
    if (!isOpen) return

    const loadRsvps = async () => {
      let backendFormatted = []
      if (isUserLoggedIn()) {
        try {
          const backendRsvps = await rsvpsApi.getMy()
          backendFormatted = (backendRsvps || []).map((item) => ({
            id: item._id,
            backendId: item._id,
            eventId: item.eventId?._id,
            author: item.eventId?.clubId?.name || 'Club Event',
            username: item.eventId?.clubId?.username || '',
            content: item.eventId?.title || 'Campus Event',
            status: item.status || 'going',
            date: item.eventId?.date || 'TBA',
            time: item.eventId?.time || 'Time to be announced',
            location: item.eventId?.location || 'Location to be announced'
          }))
        } catch (err) {
          console.warn('Could not fetch backend RSVPs:', err)
        }
      }

      try {
        const savedRsvps = JSON.parse(
          localStorage.getItem('hivex-event-rsvps') || '{}'
        )

        const formattedRsvps = Object.entries(savedRsvps).map(
          ([postKey, savedRsvp]) => {
            // Support old RSVP format
            if (typeof savedRsvp === 'string') {
              const separatorIndex = postKey.indexOf('-')
              const author =
                separatorIndex !== -1
                  ? postKey.substring(0, separatorIndex)
                  : postKey
              const content =
                separatorIndex !== -1
                  ? postKey.substring(separatorIndex + 1)
                  : ''

              return {
                id: postKey,
                author,
                content,
                status: savedRsvp,
                date: 'TBA',
                time: 'Time to be announced',
                location: 'Location to be announced'
              }
            }

            // New RSVP format
            return {
              id: postKey,
              author: savedRsvp.author || 'HiveX Event',
              username: savedRsvp.username || '',
              content: savedRsvp.content || 'Event',
              status: savedRsvp.status || '',
              date: savedRsvp.date || 'TBA',
              time: savedRsvp.time || 'Time to be announced',
              location:
                savedRsvp.location ||
                'Location to be announced'
            }
          }
        )

        // Merge: keep all backend items, add local ones if not matching any backend item
        const merged = [...backendFormatted]
        formattedRsvps.forEach((localItem) => {
          const exists = backendFormatted.some(
            (b) =>
              b.id === localItem.id ||
              b.content.toLowerCase() === localItem.content?.toLowerCase()
          )
          if (!exists) {
            merged.push(localItem)
          }
        })

        setRsvps(merged)
      } catch {
        setRsvps(backendFormatted)
      }
    }

    loadRsvps()

    window.addEventListener('storage', loadRsvps)
    window.addEventListener('hivex-rsvp-updated', loadRsvps)

    return () => {
      window.removeEventListener('storage', loadRsvps)
      window.removeEventListener('hivex-rsvp-updated', loadRsvps)
    }
  }, [isOpen])

  if (!isOpen) return null

  const getStatusLabel = (status) => {
    if (status === 'going') {
      return '✅ Going'
    }

    if (status === 'interested') {
      return '⭐ Interested'
    }

    if (status === 'not-going') {
      return '❌ Not Going'
    }

    return status
  }

  const getStatusClass = (status) => {
    if (status === 'going') {
      return 'rsvp-going'
    }

    if (status === 'interested') {
      return 'rsvp-interested'
    }

    if (status === 'not-going') {
      return 'rsvp-not-going'
    }

    return ''
  }

  const handleRemoveRsvp = async (id, eventId) => {
    if (eventId) {
      try {
        await rsvpsApi.setRSVP(eventId, 'not-going')
      } catch (err) {
        console.warn('Could not update backend RSVP:', err)
      }
    }

    const savedRsvps = JSON.parse(
      localStorage.getItem('hivex-event-rsvps') || '{}'
    )

    delete savedRsvps[id]

    localStorage.setItem(
      'hivex-event-rsvps',
      JSON.stringify(savedRsvps)
    )

    setRsvps((previous) =>
      previous.filter((item) => item.id !== id)
    )
    window.dispatchEvent(new Event('hivex-rsvp-updated'))
  }

  return (
    <div
      className="modal-backdrop fade-in"
      onClick={onClose}
    >
      <div
        className="modal-content my-rsvps-modal pop-in"
        onClick={(e) => e.stopPropagation()}
      >

        {/* HEADER */}

        <div className="modal-header">
          <div className="modal-title">

            <span className="modal-badge">
              🎟️ MY RSVPs
            </span>

            <h2>
              My Booked Tickets / RSVPs
            </h2>

          </div>

          <button
            className="modal-close-btn"
            onClick={onClose}
          >
            ✕
          </button>
        </div>


        {/* BODY */}

        <div className="modal-body">

          {rsvps.length === 0 ? (

            <div className="empty-rsvps">

              <div className="empty-rsvps-icon">
                🎟️
              </div>

              <h3>
                No RSVPs yet
              </h3>

              <p>
                When you RSVP to a HiveX event,
                it will appear here.
              </p>

              <button
                className="browse-events-btn"
                onClick={onClose}
              >
                Browse Events
              </button>

            </div>

          ) : (

            <div className="rsvp-list">

              <div className="rsvp-summary">
                <span>
                  🎫 {rsvps.length}
                  {rsvps.length === 1
                    ? ' RSVP'
                    : ' RSVPs'}
                </span>

                <span>
                  Your event activity
                </span>
              </div>


              {rsvps.map((rsvp) => (

                <div
                  key={rsvp.id}
                  className="rsvp-card"
                >

<div className="rsvp-card-top">

  <div className="rsvp-event-icon">
    📅
  </div>

  <div className="rsvp-event-info">

    <span className="rsvp-club-name">
      {rsvp.author}
    </span>

    <h3>
      {rsvp.content}
    </h3>

    <div className="rsvp-event-details">

      <span>
        📅 {rsvp.date}
      </span>

      <span>
        🕐 {rsvp.time}
      </span>

      <span>
        📍 {rsvp.location}
      </span>

    </div>

  </div>

</div>


                  <div className="rsvp-card-bottom">

                    <span
                      className={`rsvp-status ${getStatusClass(
                        rsvp.status
                      )}`}
                    >
                      {getStatusLabel(rsvp.status)}
                    </span>


                    <button
                      className="remove-rsvp-btn"
                      onClick={() =>
                        handleRemoveRsvp(rsvp.id, rsvp.eventId)
                      }
                    >
                      Remove RSVP
                    </button>

                  </div>

                </div>

              ))}

            </div>

          )}

        </div>

      </div>
    </div>
  )
}

export default MyRsvps