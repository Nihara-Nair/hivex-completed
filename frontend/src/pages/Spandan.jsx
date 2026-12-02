import { useParams, Link } from 'react-router-dom'
import './Spandan.css'
import spandan1 from '../assets/spandan/spandan1.jpeg'
import spandan2 from '../assets/spandan/spandan2.jpeg'
import spandan3 from '../assets/spandan/spandan3.jpeg'
import spandan4 from '../assets/spandan/spandan4.jpeg'

function Spandan({ onRegister }) {
  const { festId } = useParams()

  const handleBuyTicket = () => {
    if (onRegister) {
      onRegister({
        clubName: 'Spandan Fest Committee',
        eventName: 'SPANDAN 2026 Mega Campus Fest Pass',
        registrationType: 'ticket'
      })
    }
  }

  const handleVolunteerRegister = () => {
    if (onRegister) {
      onRegister({
        clubName: 'Spandan Fest Committee',
        eventName: 'Spandan 2026 Student Organizing Volunteer Crew',
        registrationType: 'volunteer'
      })
    }
  }

  return (
    <main className="spandan-page fade-in">

      {/* Back Button */}
      <Link to="/clubs" className="spandan-back-btn">
        ← Back to Campus Clubs & Fests
      </Link>

      {/* Hero Section */}
      <section className="spandan-hero">

        <div className="spandan-hero-content">

          <span className="spandan-tag">
            🎉 ANNUAL MEGA CAMPUS FEST
          </span>

          <h1>SPANDAN 2026</h1>

          <p>
            The biggest celebration of culture, creativity, concert nights,
            sports tournaments, and student talent across 3 unforgettable days.
          </p>

          <div className="spandan-hero-info">
            <span>📅 OCT 24 - 26, 2026</span>
            <span>📍 Fergusson College Campus</span>
            <span>🎭 Cultural • Concerts • Sports • Fests</span>
          </div>

          <div className="spandan-hero-buttons">
            <button
              type="button"
              className="spandan-primary-btn"
              onClick={handleBuyTicket}
            >
              🎟️ Buy Fest Pass / Ticket ➔
            </button>

            <button
              type="button"
              className="spandan-secondary-btn"
              onClick={handleVolunteerRegister}
            >
              🤝 Register as Volunteer
            </button>
          </div>

        </div>

        <div className="spandan-hero-visual">
          <div className="spandan-big-emoji">
            🎉
          </div>
        </div>

      </section>

      {/* In-person Payment Info Card */}
      <section className="spandan-section" style={{ paddingTop: 0 }}>
        <div
          style={{
            background: 'linear-gradient(135deg, #FEF9C3 0%, #FEF08A 100%)',
            border: '2.5px solid #CA8A04',
            borderRadius: 'var(--radius-lg, 16px)',
            padding: '20px 24px',
            boxShadow: '4px 4px 0px #CA8A04'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <span style={{ fontSize: '24px' }}>🎟️</span>
            <h3 style={{ margin: 0, color: '#854D0E', fontSize: '18px', fontWeight: '900' }}>
              How Fest Tickets & Passes Work (In-Person Payment & Collection):
            </h3>
          </div>
          <p style={{ margin: '0 0 12px 0', fontSize: '13.5px', color: '#713F12', lineHeight: '1.5' }}>
            Click <strong>"Buy Fest Pass / Ticket"</strong> to reserve your pass on the screen. Then visit the <strong>Fest Desk at Gymkhana Office / SAC Building Room 102</strong> to complete payment via <strong>Cash, UPI (GPay/PhonePe/Paytm QR), or College Counter</strong> and collect your stamped hologram wristband!
          </p>
          <button
            type="button"
            className="spandan-primary-btn"
            style={{ fontSize: '13px', padding: '8px 18px' }}
            onClick={handleBuyTicket}
          >
            Reserve Your Pass Now ➔
          </button>
        </div>
      </section>

      {/* About */}
      <section className="spandan-section">

        <div className="spandan-section-heading">
          <span>01</span>
          <h2>About Spandan</h2>
        </div>

        <div className="spandan-about-card">

          <p>
            Spandan is the annual flagship college fest that brings over 5,000+ students
            together through cultural performances, battle of bands, dance face-offs,
            sports tournaments, and celebrity concert nights.
          </p>

          <p>
            Students can participate, compete for grand trophies, volunteer for event management,
            and create lifelong campus memories.
          </p>

        </div>

      </section>

      {/* Current Year Highlights */}
      <section className="spandan-section">

        <div className="spandan-section-heading">
          <span>02</span>
          <h2>Spandan 2026 Highlights</h2>
        </div>

        <div className="spandan-highlights-grid">

          <div className="highlight-card">
            <span className="highlight-icon">🎭</span>
            <h3>Cultural & Drama</h3>
            <p>Stage plays, street theatre (Nukkad Natak), solo music, and classical dance competitions.</p>
          </div>

          <div className="highlight-card">
            <span className="highlight-icon">🎸</span>
            <h3>Battle of Bands</h3>
            <p>Live rock, indie, and fusion bands competing on the main amphitheatre stage.</p>
          </div>

          <div className="highlight-card">
            <span className="highlight-icon">🏆</span>
            <h3>Sports Arenas</h3>
            <p>Floodlit volleyball, 3x3 basketball, box cricket, and esports tournaments.</p>
          </div>

          <div className="highlight-card">
            <span className="highlight-icon">🌟</span>
            <h3>Celebrity Concert</h3>
            <p>Star night live musical concert and DJ party on the college main ground.</p>
          </div>

        </div>

      </section>

      {/* Schedule */}
      <section className="spandan-section" id="spandan-schedule">

        <div className="spandan-section-heading">
          <span>03</span>
          <h2>Fest Schedule</h2>
        </div>

        <div className="spandan-schedule-list">

          <div className="schedule-item">
            <div className="schedule-day">DAY 1</div>
            <div className="schedule-details">
              <h3>Inauguration & Cultural Showcases</h3>
              <p>Opening ceremony, drama competitions, art exhibitions, and classical evening.</p>
            </div>
          </div>

          <div className="schedule-item">
            <div className="schedule-day">DAY 2</div>
            <div className="schedule-details">
              <h3>Competitions & Band Wars</h3>
              <p>Sports championships, dance battles, gaming tournaments, and live band night.</p>
            </div>
          </div>

          <div className="schedule-item">
            <div className="schedule-day">DAY 3</div>
            <div className="schedule-details">
              <h3>Grand Finale & Star Concert</h3>
              <p>Award ceremony, celebrity guest performance, DJ night, and grand closing.</p>
            </div>
          </div>

        </div>

      </section>

      {/* Previous Years Gallery */}
      <section className="spandan-section">

        <div className="spandan-section-heading">
          <span>04</span>
          <h2>Spandan Memories</h2>
        </div>

        <div className="spandan-gallery">

          <div className="gallery-image-card">
            <img src={spandan1} alt="Spandan previous fest" />
            <span>Spandan Memories</span>
          </div>

          <div className="gallery-image-card">
            <img src={spandan2} alt="Spandan cultural event" />
            <span>Cultural Events</span>
          </div>

          <div className="gallery-image-card">
            <img src={spandan3} alt="Spandan performance" />
            <span>Performances</span>
          </div>

          <div className="gallery-image-card">
            <img src={spandan4} alt="Spandan celebration" />
            <span>Fest Celebrations</span>
          </div>

        </div>

      </section>

      {/* Bottom Action Section */}
      <section className="spandan-register-section">

        <div>
          <span>SPANDAN 2026</span>
          <h2>Be a part of the celebration! 🎉</h2>
          <p>
            Reserve your fest pass or join the organizing volunteer squad directly on screen!
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="spandan-register-btn"
            onClick={handleBuyTicket}
          >
            🎟️ Buy Fest Pass / Ticket ➔
          </button>

          <button
            type="button"
            className="spandan-register-btn"
            style={{ background: '#4F46E5', borderColor: '#312E81' }}
            onClick={handleVolunteerRegister}
          >
            🤝 Volunteer Registration
          </button>
        </div>

      </section>

    </main>
  )
}

export default Spandan