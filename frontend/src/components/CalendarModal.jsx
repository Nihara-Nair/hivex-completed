import { useEffect, useState } from 'react'
import { eventsApi } from '../services/api'
import './CalendarModal.css'

function CalendarModal({ isOpen, onClose }) {
  const [selectedMonth, setSelectedMonth] = useState('September 2026')

  const [events, setEvents] = useState([])

  useEffect(() => {
    if (!isOpen) return

    const loadCalendar = async () => {
      const savedEvents = JSON.parse(
        localStorage.getItem('hivex-calendar-events') || '[]'
      )

      try {
        const backendEvents = await eventsApi.getAll()
        const mapped = (backendEvents || []).map((ev) => ({
          id: ev._id,
          backendId: ev._id,
          author: ev.clubId?.name || 'Club Event',
          content: ev.title,
          date: ev.date || 'TBA',
          time: ev.time || 'TBA',
          location: ev.location || 'Campus'
        }))

        const merged = [...mapped]
        savedEvents.forEach((localEv) => {
          const exists = mapped.some(
            (b) =>
              b.id === localEv.id ||
              b.content?.toLowerCase() === localEv.content?.toLowerCase()
          )
          if (!exists) {
            merged.push(localEv)
          }
        })

        setEvents(merged)
      } catch (err) {
        console.warn('Could not load backend calendar events:', err)
        setEvents(savedEvents)
      }
    }

    loadCalendar()
  }, [isOpen])

  if (!isOpen) {
    return null
  }

  const handleRemoveEvent = (eventId) => {
    const updatedEvents = events.filter(
      (event) => event.id !== eventId
    )

    setEvents(updatedEvents)

    const savedEvents = JSON.parse(
      localStorage.getItem('hivex-calendar-events') || '[]'
    ).filter((event) => event.id !== eventId)

    localStorage.setItem(
      'hivex-calendar-events',
      JSON.stringify(savedEvents)
    )
  }

  return (
    <div
      className="modal-backdrop fade-in"
      onClick={onClose}
    >
      <div
        className="modal-content calendar-modal pop-in"
        onClick={(e) => e.stopPropagation()}
      >

        {/* Header */}
        <div className="modal-header">

          <div className="modal-title">

            <span className="modal-badge">
              📅 Timeline & Schedule
            </span>

            <h2>
              Campus Fest Calendar
            </h2>

          </div>

          <button
            className="modal-close-btn"
            onClick={onClose}
          >
            ✕
          </button>

        </div>

        {/* Body */}
        <div className="modal-body">

          {/* Month Selector */}
          <div className="calendar-month-selector">

            <button className="month-nav-btn">
              ◀
            </button>

            <h3>
              {selectedMonth}
            </h3>

            <button className="month-nav-btn">
              ▶
            </button>

          </div>

          {/* Events */}
          <div className="events-timeline">

            {events.length === 0 ? (

              <div className="timeline-event-card">

                <div className="event-details">

                  <h4>
                    No events added yet
                  </h4>

                  <p className="event-location">
                    📅 Add an event from a club post and it will appear here.
                  </p>

                </div>

              </div>

            ) : (

              events.map((evt) => (

                <div
                  key={evt.id}
                  className="timeline-event-card"
                >

                  {/* Date */}
                  <div className="event-date-box">

                    <span className="date-num">
                      {evt.date !== 'TBA'
                        ? evt.date.split(' ')[1]
                        : '--'}
                    </span>

                    <span className="date-month">
                      {evt.date !== 'TBA'
                        ? evt.date.split(' ')[0]
                        : 'TBA'}
                    </span>

                  </div>

                  {/* Details */}
                  <div className="event-details">

                    <div className="event-meta-badge">

                      <span className="tag-pill tech">
                        {evt.author}
                      </span>

                      <span className="event-time">
                        ⏰ {evt.time}
                      </span>

                    </div>

                    <h4>
                      {evt.content}
                    </h4>

                    <p className="event-location">
                      📍 {evt.location}
                    </p>

                  </div>

                  {/* Remove */}
                  <button
                    className="rsvp-btn"
                    onClick={() =>
                      handleRemoveEvent(evt.id)
                    }
                  >
                    Remove
                  </button>

                </div>

              ))

            )}

          </div>

        </div>

      </div>
    </div>
  )
}

export default CalendarModal