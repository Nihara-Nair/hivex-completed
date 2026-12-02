import { Link } from 'react-router-dom'
import './ClubCard.css'

function ClubCard({ id, name, description, icon, themeColor = 'coral', membersCount = 420, isTall = false, typeTag = 'Club' }) {
  const themeClasses = {
    coral: 'card-theme-coral',
    purple: 'card-theme-purple',
    green: 'card-theme-green',
    blue: 'card-theme-blue',
    yellow: 'card-theme-yellow',
    indigo: 'card-theme-indigo',
    teal: 'card-theme-teal',
    peach: 'card-theme-peach'
  }

  const selectedThemeClass = themeClasses[themeColor] || themeClasses.coral

  return (
    <article className={`club-3d-card ${selectedThemeClass} ${isTall ? 'tall-card' : ''} fade-in`}>
      <div className="card-inner-layout">
        {/* Left Side: Content & Typography */}
        <div className="card-text-side">
          <span className="card-type-chip">{typeTag}</span>
          <h3 className="card-title">{name}</h3>
          <p className="card-desc">{description}</p>
          <div className="card-footer-info">
            <span className="card-members">
              {typeTag === 'Annual Fest' ? '🎉 Campus Fest' : typeTag === 'Hackathon' || typeTag === 'Tournament' ? `📅 ${membersCount || 'Upcoming'}` : `👥 ${membersCount || 0} active`}
            </span>
            <Link
              to={typeTag === 'Annual Fest' ? `/fests/${id}` : typeTag === 'Hackathon' || typeTag === 'Tournament' ? `/clubs` : `/clubs/${id}`}
              className="card-explore-btn"
            >
              {typeTag === 'Annual Fest'
                ? '🎟️ Explore & Passes ➔'
                : typeTag === 'Hackathon' || typeTag === 'Tournament'
                ? '📝 Register ➔'
                : 'Join Club ➔'}
            </Link>
          </div>
        </div>

        {/* Right Side: 3D Visual Graphic Frame */}
        <div className="card-graphic-side">
          <div className="graphic-3d-bubble">
            <span className="graphic-3d-emoji">{icon || '⚡'}</span>
          </div>
        </div>
      </div>
    </article>
  )
}

export default ClubCard