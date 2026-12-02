import './AboutUsModal.css'

function AboutUsModal({ isOpen, onClose }) {
  if (!isOpen) return null

  return (
    <div className="modal-backdrop fade-in" onClick={onClose}>
      <div
        className="modal-content about-modal pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title">
            <span className="modal-badge">🐝 ABOUT HIVEX</span>
            <h2>About Our Campus Ecosystem</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="about-modal-body">
          <div className="about-hero-card">
            <div className="about-logo-icon">🐝</div>
            <div>
              <h3>HiveX Campus Platform</h3>
              <p>Connect • Discover • Experience</p>
              <small>Version 2.4.0 (MERN Edition)</small>
            </div>
          </div>

          <div className="about-info-block">
            <h4>🎯 Our Mission</h4>
            <p>
              HiveX is built to eliminate campus communication fragmentation. We bring together all student societies, cultural fests, sports tournaments, hackathons, and volunteer initiatives into a single interactive portal.
            </p>
          </div>

          <div className="about-grid">
            <div className="about-feature-item">
              <span>🎪 30+ Clubs</span>
              <p>Cultural, Technical, Sports, Social & Literary societies.</p>
            </div>

            <div className="about-feature-item">
              <span>📅 Event Schedules</span>
              <p>Real-time campus timeline and important dates alerts.</p>
            </div>

            <div className="about-feature-item">
              <span>🎉 Annual Fests</span>
              <p>Dedicated portals for Spandan & Aura Fest competitions.</p>
            </div>

            <div className="about-feature-item">
              <span>🔑 Admin Portals</span>
              <p>Tools for Club Leads & Super Administrators.</p>
            </div>
          </div>

          <div className="about-footer-note">
            <p>Crafted with ❤️ for College Students & Campus Communities.</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AboutUsModal
