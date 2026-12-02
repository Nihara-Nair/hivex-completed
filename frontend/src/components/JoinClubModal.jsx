import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './JoinClubModal.css'

function JoinClubModal({ isOpen, onClose }) {
  const [search, setSearch] = useState('')
  const navigate = useNavigate()

  if (!isOpen) return null

  const clubsList = [
    { id: 'coding-club', name: 'Coding & Tech Club', category: 'tech', members: 420, icon: '💻', desc: 'Hackathons, Web3, AI workshops & buildathons.' },
    { id: 'sports-club', name: 'Campus Sports Arena', category: 'sport', members: 680, icon: '⚽', desc: 'Football, Cricket, Basketball & Inter-college tournaments.' },
    { id: 'cultural-club', name: 'Abhinay Cultural Society', category: 'culture', members: 510, icon: '🎭', desc: 'Drama, Dance, Fashion Shows & Annual Fest management.' },
    { id: 'music-club', name: 'Harmony Music Society', category: 'music', members: 340, icon: '🎵', desc: 'Jam sessions, Battle of Bands & Vocal showcases.' },
    { id: 'design-club', name: 'Creative Design Guild', category: 'art', members: 290, icon: '🎨', desc: 'UI/UX, 3D Art, Graphic Design & Photo walks.' },
    { id: 'robotics-club', name: 'Robotics & Automation', category: 'science', members: 310, icon: '🤖', desc: 'Bot Wars, IoT projects & Drone racing.' }
  ]

  const filteredClubs = clubsList.filter(club => 
    club.name.toLowerCase().includes(search.toLowerCase()) || 
    club.desc.toLowerCase().includes(search.toLowerCase())
  )

  const handleJoin = (clubId) => {
    navigate(`/clubs/${clubId}`)
    onClose()
  }

  return (
    <div className="modal-backdrop fade-in" onClick={onClose}>
      <div className="modal-content join-modal pop-in" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <span className="modal-badge">✨ Explore & Join</span>
            <h2>Campus Clubs Directory</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div className="modal-search-box">
            <span className="search-icon">🔍</span>
            <input 
              type="text" 
              placeholder="Search club name or keyword..." 
              value={search} 
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="clubs-grid-list">
            {filteredClubs.map(club => (
              <div key={club.id} className="club-modal-card">
                <div className="club-modal-icon">{club.icon}</div>
                <div className="club-modal-info">
                  <h4>{club.name}</h4>
                  <p>{club.desc}</p>
                  <span className="club-members-count">👥 {club.members} active members</span>
                </div>
                <button className="join-now-btn" onClick={() => handleJoin(club.id)}>
                  Join +
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default JoinClubModal
