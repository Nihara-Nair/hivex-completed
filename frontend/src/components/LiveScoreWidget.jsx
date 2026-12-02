import { useState, useEffect } from 'react'
import './LiveScoreWidget.css'

function LiveScoreWidget() {
  const getInitialScoreData = () => {
    try {
      const saved = localStorage.getItem('hivex-live-sports-score')
      if (saved) return JSON.parse(saved)
    } catch {}

    // Default pre-seeded live match
    const defaultData = {
      isLive: true,
      sport: 'football',
      tournament: 'Fergusson Inter-Collegiate Cup 2026',
      matchTitle: 'Championship Semi-Final',
      team1: 'Fergusson FC',
      score1: 2,
      team2: 'SPPU Tigers',
      score2: 1,
      status: '2nd Half • 78’',
      venue: 'Main Gymkhana Sports Ground',
      lastUpdated: 'Just now'
    }

    try {
      localStorage.setItem('hivex-live-sports-score', JSON.stringify(defaultData))
    } catch {}

    return defaultData
  }

  const [matchData, setMatchData] = useState(getInitialScoreData)

  useEffect(() => {
    const handleScoreUpdate = () => {
      setMatchData(getInitialScoreData())
    }

    window.addEventListener('hivex-score-updated', handleScoreUpdate)
    window.addEventListener('storage', handleScoreUpdate)

    return () => {
      window.removeEventListener('hivex-score-updated', handleScoreUpdate)
      window.removeEventListener('storage', handleScoreUpdate)
    }
  }, [])

  if (!matchData) return null

  // Animated Graphic selector according to active sport
  const renderAnimatedSportVisual = (sport) => {
    switch (sport?.toLowerCase()) {
      case 'basketball':
        return (
          <div className="sports-anim-container basketball-anim">
            <div className="court-backboard"></div>
            <div className="bouncing-ball basketball-ball">🏀</div>
            <div className="impact-ring"></div>
          </div>
        )
      case 'volleyball':
        return (
          <div className="sports-anim-container volleyball-anim">
            <div className="volleyball-net"></div>
            <div className="bouncing-ball volleyball-ball">🏐</div>
          </div>
        )
      case 'cricket':
        return (
          <div className="sports-anim-container cricket-anim">
            <div className="cricket-wickets">🏏</div>
            <div className="bouncing-ball cricket-ball">🔴</div>
          </div>
        )
      case 'badminton':
        return (
          <div className="sports-anim-container badminton-anim">
            <div className="bouncing-ball shuttle-cock">🏸</div>
          </div>
        )
      case 'football':
      default:
        return (
          <div className="sports-anim-container football-anim">
            <div className="goal-post"></div>
            <div className="bouncing-ball football-ball">⚽</div>
            <div className="grass-turf"></div>
          </div>
        )
    }
  }

  return (
    <div className="live-sports-widget-card fade-in">
      {/* HEADER WITH LIVE BADGE & ANIMATION */}
      <div className="live-widget-top">
        <div className="live-status-indicator">
          {matchData.isLive ? (
            <span className="live-pulsing-badge">
              <span className="live-dot-pulse"></span>
              LIVE MATCH
            </span>
          ) : (
            <span className="live-pulsing-badge final-badge">
              🏁 FINAL SCORE
            </span>
          )}
          <span className="tournament-tag">{matchData.tournament || 'Campus Sports'}</span>
        </div>

        {/* ANIMATED SPORT IMAGE / ICON */}
        <div className="live-sports-anim-frame">
          {renderAnimatedSportVisual(matchData.sport)}
        </div>
      </div>

      {/* MATCH TITLE */}
      <div className="live-match-details">
        <h4 className="match-title-text">{matchData.matchTitle || 'Live Campus Match'}</h4>
        <span className="match-period-badge">⏱ {matchData.status || 'Ongoing'}</span>
      </div>

      {/* DYNAMIC SCOREBOARD */}
      <div className="live-scoreboard-box">
        <div className="scoreboard-team team-left">
          <span className="team-name">{matchData.team1 || 'Team A'}</span>
          <span className="team-score">{matchData.score1 ?? 0}</span>
        </div>

        <div className="score-vs-divider">
          <span>VS</span>
        </div>

        <div className="scoreboard-team team-right">
          <span className="team-score">{matchData.score2 ?? 0}</span>
          <span className="team-name">{matchData.team2 || 'Team B'}</span>
        </div>
      </div>

      {/* FOOTER VENUE & ADMIN SYNC */}
      <div className="live-widget-footer">
        <span className="live-venue-text">
          📍 {matchData.venue || 'Gymkhana Sports Arena'}
        </span>
        <span className="live-sync-indicator">
          ⚡ Updated by Sports Admin
        </span>
      </div>
    </div>
  )
}

export default LiveScoreWidget
