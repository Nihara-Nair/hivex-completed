import { useEffect, useState } from 'react'
import { savedItemsApi } from '../services/api'
import { isUserLoggedIn } from '../utils/auth'
import './MySaved.css'

function MySaved({ isOpen, onClose }) {
  const [savedItems, setSavedItems] = useState([])

  useEffect(() => {
    if (!isOpen) return

    const loadSavedItems = async () => {
      let backendFormatted = []
      if (isUserLoggedIn()) {
        try {
          const backendList = await savedItemsApi.getMy()
          backendFormatted = (backendList || []).map((entry) => {
            const doc = entry.item || {}
            const isEvent = entry.itemType === 'event' || doc.eventDate || doc.date
            return {
              id: doc._id || entry._id,
              savedRecordId: entry._id,
              savedType: isEvent ? 'event' : 'announcement',
              author: doc.clubId?.name || doc.authorId?.name || 'HiveX',
              content: doc.title ? `${doc.title}\n${doc.content || doc.description || ''}` : (doc.content || doc.description || ''),
              date: doc.date || doc.eventDate || 'TBA',
              time: doc.time || doc.eventTime || 'TBA',
              location: doc.location || doc.eventLocation || 'TBA'
            }
          })
        } catch (err) {
          console.warn('Could not load backend saved items:', err)
        }
      }

      try {
        const savedEvents = JSON.parse(
          localStorage.getItem('hivex-calendar-events') || '[]'
        )

        const savedPosts = JSON.parse(
          localStorage.getItem('hivex-saved-posts') || '[]'
        )

        const localItems = [
          ...savedEvents.map((event) => ({
            ...event,
            savedType: 'event'
          })),

          ...savedPosts.map((post) => ({
            ...post,
            savedType: 'announcement'
          }))
        ]

        const merged = [...backendFormatted]
        localItems.forEach((localItem) => {
          const exists = backendFormatted.some(
            (b) => b.id === localItem.id || b.content === localItem.content
          )
          if (!exists) {
            merged.push(localItem)
          }
        })

        setSavedItems(merged)
      } catch {
        setSavedItems(backendFormatted)
      }
    }

    loadSavedItems()

    window.addEventListener('storage', loadSavedItems)

    return () => {
      window.removeEventListener('storage', loadSavedItems)
    }
  }, [isOpen])

  if (!isOpen) return null

  const removeSavedItem = async (item) => {
    if (item.savedRecordId && isUserLoggedIn()) {
      try {
        await savedItemsApi.remove(item.savedRecordId)
      } catch (err) {
        console.warn('Could not remove backend saved item:', err)
      }
    }

    if (item.savedType === 'event') {
      const savedEvents = JSON.parse(
        localStorage.getItem('hivex-calendar-events') || '[]'
      )

      const updatedEvents = savedEvents.filter(
        (event) => event.id !== item.id
      )

      localStorage.setItem(
        'hivex-calendar-events',
        JSON.stringify(updatedEvents)
      )
    }

    if (item.savedType === 'announcement') {
      const savedPosts = JSON.parse(
        localStorage.getItem('hivex-saved-posts') || '[]'
      )

      const updatedPosts = savedPosts.filter(
        (post) => post.id !== item.id
      )

      localStorage.setItem(
        'hivex-saved-posts',
        JSON.stringify(updatedPosts)
      )
    }

    setSavedItems((previous) =>
      previous.filter(
        (savedItem) =>
          !(
            savedItem.id === item.id &&
            savedItem.savedType === item.savedType
          )
      )
    )
  }

  return (
    <div
      className="modal-backdrop fade-in"
      onClick={onClose}
    >
      <div
        className="modal-content my-saved-modal pop-in"
        onClick={(e) => e.stopPropagation()}
      >

        {/* HEADER */}

        <div className="modal-header">

          <div className="modal-title">

            <span className="modal-badge">
              ⭐ SAVED
            </span>

            <h2>
              Saved Events & Announcements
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

          {savedItems.length === 0 ? (

            <div className="empty-saved">

              <div className="empty-saved-icon">
                ⭐
              </div>

              <h3>
                Nothing saved yet
              </h3>

              <p>
                Save events and announcements you
                want to come back to later.
              </p>

              <button
                className="saved-close-btn"
                onClick={onClose}
              >
                Back to HiveX
              </button>

            </div>

          ) : (

            <div className="saved-list">

              <div className="saved-summary">
                ⭐ {savedItems.length}
                {savedItems.length === 1
                  ? ' saved item'
                  : ' saved items'}
              </div>


              {savedItems.map((item) => (

                <div
                  key={`${item.savedType}-${item.id}`}
                  className="saved-card"
                >

                  <div className="saved-card-header">

                    <div className="saved-item-icon">
                      {item.savedType === 'event'
                        ? '📅'
                        : '📢'}
                    </div>

                    <div className="saved-item-heading">

                      <span className="saved-type-label">
                        {item.savedType === 'event'
                          ? 'SAVED EVENT'
                          : 'SAVED ANNOUNCEMENT'}
                      </span>

                      <h3>
                        {item.author}
                      </h3>

                    </div>

                  </div>


                  <p className="saved-content">
                    {item.content}
                  </p>


                  {item.savedType === 'event' && (

                    <div className="saved-event-details">

                      <span>
                        📅 {item.date || 'TBA'}
                      </span>

                      <span>
                        🕐 {item.time || 'TBA'}
                      </span>

                      <span>
                        📍 {item.location || 'TBA'}
                      </span>

                    </div>

                  )}


                  <div className="saved-card-footer">

                    <span className="saved-status">
                      ⭐ Saved
                    </span>

                    <button
                      className="remove-saved-btn"
                      onClick={() =>
                        removeSavedItem(item)
                      }
                    >
                      Remove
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

export default MySaved