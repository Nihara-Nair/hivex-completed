import { useState, useEffect } from 'react'
import ClubCard from '../components/ClubCard'
import { clubs } from '../data/clubs'
import { clubsApi } from '../services/api'
import './Clubs.css'

function Clubs() {
  const [activeTab, setActiveTab] = useState('clubs')
  const [searchQuery, setSearchQuery] = useState('')
  const [backendClubs, setBackendClubs] = useState([])

  useEffect(() => {
    clubsApi.getAll()
      .then((data) => {
        if (Array.isArray(data)) {
          setBackendClubs(data)
        }
      })
      .catch((err) => {
        console.error('Failed to load clubs from backend:', err)
      })
  }, [])

  // Real HiveX clubs
  const clubsList = clubs.map((club, index) => {
    const match = backendClubs.find(
      (b) => b.username === club.id || b.name?.toLowerCase() === club.name?.toLowerCase()
    )

    return {
      ...club,
      themeColor: [
        'indigo',
        'coral',
        'purple',
        'blue',
        'yellow'
      ][index],
      membersCount: match?.members?.length || 0,
      backendId: match?._id,
      typeTag: 'Club',
      isTall: index === 2
    }
  })

  // Campus Events
  const eventsList = [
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

  // Campus Fests
  const festsList = [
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