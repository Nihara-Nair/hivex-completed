import './SocialMediaModal.css'

function SocialMediaModal({ isOpen, onClose }) {
  if (!isOpen) return null

  const socials = [
    {
      name: 'Instagram',
      handle: '@hivex_campus',
      icon: '📸',
      color: '#E1306C',
      url: 'https://instagram.com',
      desc: 'Daily campus event highlights & fest photos'
    },
    {
      name: 'Discord Community',
      handle: 'HiveX Student Hub',
      icon: '💬',
      color: '#5865F2',
      url: 'https://discord.com',
      desc: 'Chat rooms for all 30+ clubs & hackathon teams'
    },
    {
      name: 'LinkedIn',
      handle: 'HiveX Campus Network',
      icon: '💼',
      color: '#0A66C2',
      url: 'https://linkedin.com',
      desc: 'Alumni connections, internships & placements'
    },
    {
      name: 'X (Twitter)',
      handle: '@HiveX_Official',
      icon: '🐦',
      color: '#1DA1F2',
      url: 'https://x.com',
      desc: 'Instant urgent notices & fest updates'
    },
    {
      name: 'WhatsApp Channels',
      handle: 'HiveX Announcements',
      icon: '💚',
      color: '#25D366',
      url: 'https://whatsapp.com',
      desc: 'Direct mobile alerts for key dates & fests'
    }
  ]

  return (
    <div className="modal-backdrop fade-in" onClick={onClose}>
      <div
        className="modal-content socials-modal pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title">
            <span className="modal-badge">🌐 OUR SOCIAL MEDIA</span>
            <h2>Connect with HiveX</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="socials-modal-body">
          <p className="socials-subtitle">
            Stay connected across all official HiveX social media channels & student chat groups.
          </p>

          <div className="socials-list">
            {socials.map((social) => (
              <a
                key={social.name}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="social-card-item"
              >
                <div className="social-icon-box" style={{ background: `${social.color}15`, borderColor: social.color }}>
                  <span style={{ fontSize: '24px' }}>{social.icon}</span>
                </div>
                <div className="social-info">
                  <div className="social-title-row">
                    <strong>{social.name}</strong>
                    <span className="social-handle" style={{ color: social.color }}>{social.handle}</span>
                  </div>
                  <p>{social.desc}</p>
                </div>
                <span className="social-arrow">➔</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default SocialMediaModal
