import { useState, useEffect } from 'react'
import ClubCard from '../components/ClubCard'
import { clubs } from '../data/clubs'
import { clubsApi, eventsApi } from '../services/api'
import './Clubs.css'

function Clubs() {
  const [activeTab, setActiveTab] = useState('clubs')
  const [searchQuery, setSearchQuery] = useState('')
  const [backendClubs, setBackendClubs] = useState([])
  const [backendClubsLoaded, setBackendClubsLoaded] = useState(false)
  const [backendEvents, setBackendEvents] = useState([])
  const [backendEventsLoaded, setBackendEventsLoaded] = useState(false)

  useEffect(() => {
    const loadClubs = () => {
      clubsApi.getAll()
        .then((data) => {
          if (Array.isArray(data)) {
            setBackendClubs(data)
            setBackendClubsLoaded(true)
          }
        })
        .catch((err) => {
          console.error('Failed to load clubs from backend:', err)
        })
    }

    const loadEvents = () => {
      eventsApi.getAll()
        .then((data) => {
          if (Array.isArray(data)) {
            setBackendEvents(data)
            setBackendEventsLoaded(true)
          }
        })
        .catch((err) => {
          console.error('Failed to load events from backend:', err)
        })
    }

    loadClubs()
    loadEvents()

    window.addEventListener('hivex-clubs-updated', loadClubs)
    window.addEventListener('hivex-events-updated', loadEvents)
    return () => {
      window.removeEventListener('hivex-clubs-updated', loadClubs)
      window.removeEventListener('hivex-events-updated', loadEvents)
    }
  }, [])

  const themePalette = ['indigo', 'coral', 'purple', 'blue', 'yellow']

  // Real HiveX clubs from DB (falls back to static seed only if backend is unavailable)
  const clubsList = backendClubsLoaded
    ? backendClubs.map((match, index) => ({
        id: match.username || match._id,
        name: match.name,
        username: `@${match.username || match._id}`,
        description: match.description || '',
        icon: match.icon || '🎪',
        themeColor: themePalette[index % themePalette.length],
        membersCount: match.memberCount ?? match.members?.length ?? 0,
        backendId: match._id,
        typeTag: 'Club',
        isTall: index === 2
      }))
    : clubs.map((club, index) => ({
        ...club,
        themeColor: themePalette[index % themePalette.length],
        membersCount: 0,
        typeTag: 'Club',
        isTall: index === 2
      }))

  const isFestEvent = (ev) => {
    const text = `${ev.title || ''} ${ev.description || ''}`.toLowerCase()
    return text.includes('fest') || text.includes('spandan')
  }

  // Campus Events (from DB when loaded; static fallback only if DB is unreachable or empty with no DB events)
  const defaultEventsList = [
    {
      id: 'event-codesprint',
      name: 'CodeSprint 2026',
      description:
        '24-Hour AI & Web Development Hackathon with exciting challenges and prizes.',
      icon: '⚡',
      themeColor: 'indigo',
      membersCount: 'SEP 08',
      typeTag: 'Hackathon'
    },
    {
      id: 'event-sports',
      name: 'Campus Sports Tournament',
      description:
        'Inter-college sports matches, team competitions and championship finals.',
      icon: '🏆',
      themeColor: 'coral',
      membersCount: 'SEP 12',
      typeTag: 'Tournament'
    },
    {
      id: 'event-music',
      name: 'Battle of the Bands',
      description:
        'A live music event featuring performances from talented students.',
      icon: '🎸',
      themeColor: 'blue',
      membersCount: 'SEP 24',
      typeTag: 'Music'
    }
  ]

  const dbRegularEvents = backendEvents
    .filter((ev) => !isFestEvent(ev))
    .map((ev, index) => ({
      id: ev.clubId?.username || ev._id,
      name: ev.title,
      description: ev.description || `${ev.clubId?.name || 'Campus'} event at ${ev.location || 'Campus'}`,
      icon: ev.clubId?.icon || '📅',
      themeColor: themePalette[index % themePalette.length],
      membersCount: ev.date || 'Upcoming',
      typeTag: 'Tournament'
    }))

  const eventsList = backendEventsLoaded ? dbRegularEvents : defaultEventsList

  // Campus Fests
  const dbFestEvents = backendEvents
    .filter((ev) => isFestEvent(ev))
    .map((ev, index) => ({
      id: ev.clubId?.username || 'spandan',
      name: ev.title,
      description: ev.description || 'Campus Fest event',
      icon: ev.clubId?.icon || '🎉',
      themeColor: themePalette[(index + 2) % themePalette.length],
      membersCount: ev.date || '',
      typeTag: 'Annual Fest',
      isTall: index === 0
    }))

  const festsList = [
    ...dbFestEvents,
    {
      id: 'spandan',
      name: 'Spandan',
      description:
        'The annual college fest featuring cultural activities, performances, competitions and student events.',
      icon: '🎉',
      themeColor: 'purple',
      membersCount: '',
      typeTag: 'Annual Fest',
      isTall: true
    }
  ]

  const getCurrentList = () => {
    let list = clubsList

    if (activeTab === 'events') {
      list = eventsList
    }

    if (activeTab === 'fests') {
      list = festsList
    }

    return list.filter(
      (item) =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        item.typeTag.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }

  const filteredItems = getCurrentList()

  return (
    <main className="clubs-sketch-page fade-in">

      {/* Clubs / Events / Fests Tabs */}
      <section className="sketch-tabs-header">
        <div className="tab-buttons-row">

          <button
            className={`sketch-tab-btn ${
              activeTab === 'clubs' ? 'active' : ''
            }`}
            onClick={() => setActiveTab('clubs')}
          >
            <span className="tab-dot"></span>
            Clubs
          </button>

          <span className="tab-separator">•</span>

          <button
            className={`sketch-tab-btn ${
              activeTab === 'events' ? 'active' : ''
            }`}
            onClick={() => setActiveTab('events')}
          >
            <span className="tab-dot"></span>
            Events
          </button>

          <span className="tab-separator">•</span>

          <button
            className={`sketch-tab-btn ${
              activeTab === 'fests' ? 'active' : ''
            }`}
            onClick={() => setActiveTab('fests')}
          >
            <span className="tab-dot"></span>
            Fests
          </button>

        </div>
      </section>

      {/* Search */}
      <div className="clubs-search-bar">
        <span className="search-icon">🔍</span>

        <input
          type="text"
          placeholder={`Search ${activeTab}...`}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />

        {searchQuery && (
          <button
            className="clear-search-btn"
            onClick={() => setSearchQuery('')}
          >
            ✕
          </button>
        )}
      </div>

      {/* Cards */}
      <section className="clubs-3d-grid">
        {filteredItems.length > 0 ? (
          filteredItems.map((item) => (
            <ClubCard
              key={item.id}
              id={item.id}
              name={item.name}
              description={item.description}
              icon={item.icon}
              themeColor={item.themeColor}
              membersCount={item.membersCount}
              isTall={item.isTall}
              typeTag={item.typeTag}
            />
          ))
        ) : (
          <div className="no-results">
            <h3>No results found</h3>
            <p>
              Try searching for a different club, event or fest.
            </p>
          </div>
        )}
      </section>

    </main>
  )
}

export default Clubs