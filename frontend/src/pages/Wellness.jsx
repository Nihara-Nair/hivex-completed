import { useEffect, useMemo, useState } from 'react'
import { isUserLoggedIn, getLoggedInStudent } from '../utils/auth'
import { wellnessApi } from '../services/api'
import LoginRequiredModal from '../components/LoginRequiredModal'
import './Wellness.css'

const moods = [
  {
    id: 'great',
    emoji: '😄',
    label: 'Great',
    value: 5
  },
  {
    id: 'good',
    emoji: '🙂',
    label: 'Good',
    value: 4
  },
  {
    id: 'okay',
    emoji: '😐',
    label: 'Okay',
    value: 3
  },
  {
    id: 'low',
    emoji: '😔',
    label: 'Low',
    value: 2
  },
  {
    id: 'stressed',
    emoji: '😣',
    label: 'Stressed',
    value: 1
  }
]

const reflectionOptions = [
  {
    id: 'calm',
    emoji: '🌿',
    title: 'Help me calm down',
    response:
      'Let’s slow things down for a moment. Take a few gentle breaths and focus only on what you need right now. You do not have to solve everything at once.'
  },
  {
    id: 'organize',
    emoji: '📝',
    title: 'Help me organize my thoughts',
    response:
      'Try separating what is in your control from what is not. Pick one small thing you can act on today and leave the rest for later.'
  },
  {
    id: 'write',
    emoji: '💬',
    title: 'I just want to write',
    response:
      'That’s completely okay. You can use this space without needing to make everything sound positive or perfect. Just put your thoughts into words.'
  },
  {
    id: 'tomorrow',
    emoji: '🌟',
    title: 'Help me plan tomorrow',
    response:
      'Keep tomorrow simple. Choose one important task, one thing that supports your wellbeing, and one thing you genuinely look forward to.'
  }
]

const mapBackendEntry = (doc, studentEmail) => {
  const mappedMoodId = doc.mood === 'excellent' ? 'great' : doc.mood
  const moodData = moods.find((m) => m.id === mappedMoodId) || moods[2]
  return {
    id: doc._id,
    backendId: doc._id,
    date: doc.date,
    studentEmail: studentEmail || 'student@hivex.local',
    moodId: moodData.id,
    moodLabel: moodData.label,
    moodEmoji: moodData.emoji,
    moodValue: moodData.value,
    journal: doc.journal || '',
    reflection: doc.reflection || '',
    response: doc.supportiveResponse || '',
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
  }
}

function Wellness() {
  const currentStudent = getLoggedInStudent() || {
    name: 'Current Student',
    email: 'student@hivex.local'
  }

  const today = new Date()
    .toISOString()
    .split('T')[0]

  const [entries, setEntries] = useState(() => {
    const saved = JSON.parse(
      localStorage.getItem('hivex-wellness-entries') ||
        '[]'
    )

    return saved
  })

  const todayEntry = entries.find(
    (entry) =>
      entry.date === today &&
      entry.studentEmail === currentStudent.email
  )

  const [selectedMood, setSelectedMood] =
    useState(todayEntry?.moodId || '')

  const [journalText, setJournalText] =
    useState(todayEntry?.journal || '')

  const [response, setResponse] = useState(
    todayEntry?.response || ''
  )

  const [activeReflection, setActiveReflection] =
    useState(todayEntry?.reflection || '')

  const [activePeriod, setActivePeriod] =
    useState('week')

  const [authModal, setAuthModal] = useState({
    isOpen: false,
    actionName: ''
  })

  useEffect(() => {
    if (!isUserLoggedIn()) return

    let isMounted = true
    const loadEntries = async () => {
      try {
        const list = await wellnessApi.getMy()
        if (!isMounted || !Array.isArray(list)) return

        const mapped = list.map((doc) =>
          mapBackendEntry(doc, currentStudent.email)
        )

        setEntries((prev) => {
          const localOnly = prev.filter(
            (e) =>
              !e.backendId &&
              !mapped.some((b) => b.date === e.date && e.studentEmail === currentStudent.email)
          )
          return [...mapped, ...localOnly]
        })

        const backendToday = mapped.find((e) => e.date === today)
        if (backendToday) {
          setSelectedMood(backendToday.moodId)
          setJournalText(backendToday.journal)
          setResponse(backendToday.response)
          setActiveReflection(backendToday.reflection)
        }
      } catch (err) {
        console.warn('Could not load wellness entries from backend:', err)
      }
    }

    loadEntries()
    return () => {
      isMounted = false
    }
  }, [currentStudent.email, today])

  const getSupportiveResponse = (
    text,
    moodId
  ) => {
    const content = text.toLowerCase()

    if (
      content.includes('exam') ||
      content.includes('study') ||
      content.includes('assignment') ||
      content.includes('college')
    ) {
      return `It sounds like academics are taking up a lot of space in your mind right now. ${moodId === 'stressed' || moodId === 'low'
        ? 'It is okay to feel overwhelmed sometimes.'
        : 'Remember to give yourself short breaks while working.'
      } Try choosing one small academic task to focus on instead of thinking about everything at once.`
    }

    if (
      content.includes('tired') ||
      content.includes('exhausted') ||
      content.includes('sleep')
    ) {
      return 'It sounds like your energy may be running low. If you can, give yourself some time to rest and recharge. Even a short break can help you reset.'
    }

    if (
      content.includes('angry') ||
      content.includes('mad') ||
      content.includes('annoyed')
    ) {
      return 'It sounds like something really frustrated you today. Before reacting, give yourself a little space to process what happened. You can come back to the situation when you feel calmer.'
    }

    if (
      content.includes('sad') ||
      content.includes('lonely') ||
      content.includes('alone')
    ) {
      return 'It sounds like today may have felt emotionally heavy. You do not have to handle every difficult feeling by yourself. Consider reaching out to someone you trust or giving yourself some gentle time and space.'
    }

    if (
      content.includes('happy') ||
      content.includes('excited') ||
      content.includes('good')
    ) {
      return 'It sounds like there was something positive in your day. Take a moment to notice what contributed to that feeling. Those small moments are worth remembering.'
    }

    if (!text.trim()) {
      return 'You can write whatever feels comfortable here. There is no need to make your journal sound a certain way.'
    }

    return 'Thank you for checking in with yourself today. Sometimes putting our thoughts into words helps us understand them a little better. What is one small thing you would like to give yourself today?'
  }

  const saveCheckIn = async () => {
    if (!isUserLoggedIn()) {
      setAuthModal({
        isOpen: true,
        actionName: 'write and save daily wellness journal entries'
      })
      return
    }

    if (!selectedMood) {
      alert('Please select your mood first.')
      return
    }

    const selectedMoodData = moods.find(
      (mood) => mood.id === selectedMood
    )

    const generatedResponse =
      getSupportiveResponse(
        journalText,
        selectedMood
      )

    let savedEntry = null
    try {
      const backendMood = selectedMood === 'great' ? 'excellent' : selectedMood
      const res = await wellnessApi.createOrUpdate({
        date: today,
        mood: backendMood,
        reflection: activeReflection || '',
        journal: journalText.trim()
      })
      if (res?.entry) {
        savedEntry = mapBackendEntry(res.entry, currentStudent.email)
      }
    } catch (err) {
      alert(err?.message || 'Failed to save wellness check-in to server.')
      return
    }

    const newEntry = savedEntry || {
      id: todayEntry?.id || Date.now(),
      date: today,
      studentEmail: currentStudent.email,
      moodId: selectedMood,
      moodLabel: selectedMoodData.label,
      moodEmoji: selectedMoodData.emoji,
      moodValue: selectedMoodData.value,
      journal: journalText.trim(),
      response: generatedResponse,
      createdAt:
        todayEntry?.createdAt ||
        new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    const finalResponse = savedEntry?.response || generatedResponse

    const updatedEntries = todayEntry
      ? entries.map((entry) =>
          entry.id === todayEntry.id || entry.date === today
            ? newEntry
            : entry
        )
      : [newEntry, ...entries]

    setEntries(updatedEntries)
    setResponse(finalResponse)

    const localOnly = updatedEntries.filter((e) => !e.backendId)
    localStorage.setItem(
      'hivex-wellness-entries',
      JSON.stringify(localOnly)
    )

    alert(
      'Your wellness check-in has been saved 💜'
    )
  }

  const handleReflection = (option) => {
    setActiveReflection(option.id)
    setResponse(option.response)
  }

  const clearToday = () => {
    if (!todayEntry) {
      return
    }

    const updatedEntries = entries.filter(
      (entry) => entry.id !== todayEntry.id
    )

    setEntries(updatedEntries)
    setSelectedMood('')
    setJournalText('')
    setResponse('')
    setActiveReflection('')

    localStorage.setItem(
      'hivex-wellness-entries',
      JSON.stringify(updatedEntries)
    )
  }

  const studentEntries = useMemo(() => {
    return entries
      .filter(
        (entry) =>
          entry.studentEmail ===
          currentStudent.email
      )
      .sort(
        (a, b) =>
          new Date(b.date) -
          new Date(a.date)
      )
  }, [entries, currentStudent.email])

  const periodEntries = useMemo(() => {
    const now = new Date()

    return studentEntries.filter((entry) => {
      const entryDate = new Date(entry.date)
      const difference =
        now.getTime() -
        entryDate.getTime()

      if (activePeriod === 'week') {
        return (
          difference <=
          7 * 24 * 60 * 60 * 1000
        )
      }

      return (
        entryDate.getMonth() ===
          now.getMonth() &&
        entryDate.getFullYear() ===
          now.getFullYear()
      )
    })
  }, [
    studentEntries,
    activePeriod
  ])

  const averageMood = useMemo(() => {
    if (periodEntries.length === 0) {
      return 0
    }

    const total = periodEntries.reduce(
      (sum, entry) =>
        sum + entry.moodValue,
      0
    )

    return (
      total / periodEntries.length
    ).toFixed(1)
  }, [periodEntries])

  const moodCounts = useMemo(() => {
    return moods.map((mood) => ({
      ...mood,
      count: periodEntries.filter(
        (entry) =>
          entry.moodId === mood.id
      ).length
    }))
  }, [periodEntries])

  const getOverallReflection = () => {
    if (periodEntries.length === 0) {
      return 'Start checking in regularly and your wellness patterns will appear here.'
    }

    const positiveDays =
      periodEntries.filter(
        (entry) =>
          entry.moodValue >= 4
      ).length

    const difficultDays =
      periodEntries.filter(
        (entry) =>
          entry.moodValue <= 2
      ).length

    if (
      positiveDays >
      difficultDays
    ) {
      return 'You have had more positive check-ins during this period. Notice what activities, people or routines seem to support those better days.'
    }

    if (
      difficultDays >
      positiveDays
    ) {
      return 'You have had several more difficult check-ins during this period. Consider giving yourself extra space for rest and reaching out to someone you trust if you need support.'
    }

    return 'Your check-ins have been fairly mixed. Keep noticing what affects your mood without judging yourself for having different kinds of days.'
  }

  return (
    <main className="wellness-page fade-in">

      {/* HERO */}

      <section className="wellness-hero">

        <div className="wellness-hero-content">

          <span className="wellness-badge">
            🧘 STUDENT WELLNESS
          </span>

          <h1>
            How are you
            <br />
            <span>feeling today?</span>
          </h1>

          <p>
            A private space to check in with
            yourself, write your thoughts and
            understand your wellbeing patterns.
          </p>

        </div>

        <div className="wellness-hero-icon">
          🌿
        </div>

      </section>


      {/* DAILY CHECK-IN */}

      <section className="wellness-card checkin-card">

        <div className="section-heading">

          <div>
            <span className="section-kicker">
              DAILY CHECK-IN
            </span>

            <h2>
              Choose your mood
            </h2>

            <p>
              There is no right or wrong answer.
              Just choose what feels closest today.
            </p>
          </div>

          <span className="today-badge">
            {today}
          </span>

        </div>


        <div className="mood-grid">

          {moods.map((mood) => (

            <button
              key={mood.id}
              type="button"
              className={`mood-button ${
                selectedMood === mood.id
                  ? 'selected'
                  : ''
              }`}
              onClick={() =>
                setSelectedMood(mood.id)
              }
            >

              <span className="mood-emoji">
                {mood.emoji}
              </span>

              <span className="mood-label">
                {mood.label}
              </span>

            </button>

          ))}

        </div>

      </section>


      {/* JOURNAL */}

      <section className="wellness-card journal-card">

        <div className="section-heading">

          <div>
            <span className="section-kicker">
              JOURNAL
            </span>

            <h2>
              What's on your mind?
            </h2>

            <p>
              Write freely. You don't need to
              make it perfect.
            </p>
          </div>

          <span className="journal-icon">
            📝
          </span>

        </div>


        <textarea
          className="wellness-journal-input"
          value={journalText}
          onChange={(e) =>
            setJournalText(e.target.value)
          }
          placeholder="Write about your day, something that happened, how you're feeling, what you're thinking about..."
          rows="7"
        />


        <div className="journal-footer">

          <span>
            {journalText.length} characters
          </span>

          <button
            type="button"
            className="save-checkin-btn"
            onClick={saveCheckIn}
          >
            💜 Save Today's Check-In
          </button>

        </div>

      </section>


      {/* SUPPORTIVE RESPONSE */}

      {(response || todayEntry) && (

        <section className="wellness-card response-card">

          <div className="response-heading">

            <span className="response-icon">
              💬
            </span>

            <div>
              <span className="section-kicker">
                YOUR REFLECTION
              </span>

              <h2>
                A little thought for you
              </h2>
            </div>

          </div>


          <div className="response-message">
            <p>
              {response ||
                todayEntry?.response}
            </p>
          </div>


          <div className="reflection-options">

            <p>
              What would help you right now?
            </p>

            <div className="reflection-buttons">

              {reflectionOptions.map(
                (option) => (

                  <button
                    key={option.id}
                    type="button"
                    className={`reflection-btn ${
                      activeReflection ===
                      option.id
                        ? 'selected'
                        : ''
                    }`}
                    onClick={() =>
                      handleReflection(
                        option
                      )
                    }
                  >
                    <span>
                      {option.emoji}
                    </span>

                    {option.title}
                  </button>

                )
              )}

            </div>

          </div>

        </section>

      )}


      {/* ANALYSIS */}

      <section className="wellness-card analysis-card">

        <div className="analysis-header">

          <div>

            <span className="section-kicker">
              WELLNESS INSIGHTS
            </span>

            <h2>
              Understand your patterns
            </h2>

            <p>
              Your check-ins are summarized
              here to help you notice trends.
            </p>

          </div>


          <div className="period-toggle">

            <button
              type="button"
              className={
                activePeriod === 'week'
                  ? 'active'
                  : ''
              }
              onClick={() =>
                setActivePeriod('week')
              }
            >
              This Week
            </button>

            <button
              type="button"
              className={
                activePeriod === 'month'
                  ? 'active'
                  : ''
              }
              onClick={() =>
                setActivePeriod('month')
              }
            >
              This Month
            </button>

          </div>

        </div>


        <div className="wellness-stat-grid">

          <div className="wellness-stat">

            <span>
              📅
            </span>

            <strong>
              {periodEntries.length}
            </strong>

            <small>
              Check-ins
            </small>

          </div>


          <div className="wellness-stat">

            <span>
              💜
            </span>

            <strong>
              {averageMood || '—'}
            </strong>

            <small>
              Average mood
            </small>

          </div>


          <div className="wellness-stat">

            <span>
              🌟
            </span>

            <strong>
              {
                periodEntries.filter(
                  (entry) =>
                    entry.moodValue >= 4
                ).length
              }
            </strong>

            <small>
              Positive days
            </small>

          </div>


          <div className="wellness-stat">

            <span>
              🌧️
            </span>

            <strong>
              {
                periodEntries.filter(
                  (entry) =>
                    entry.moodValue <= 2
                ).length
              }
            </strong>

            <small>
              Difficult days
            </small>

          </div>

        </div>


        <div className="mood-analysis">

          <h3>
            Mood distribution
          </h3>

          <div className="mood-bars">

            {moodCounts.map((mood) => {

              const maxCount =
                Math.max(
                  ...moodCounts.map(
                    (item) =>
                      item.count
                  ),
                  1
                )

              const width =
                (mood.count /
                  maxCount) *
                100

              return (

                <div
                  className="mood-bar-row"
                  key={mood.id}
                >

                  <span className="mood-bar-label">
                    {mood.emoji}{' '}
                    {mood.label}
                  </span>

                  <div className="mood-bar-track">

                    <div
                      className="mood-bar-fill"
                      style={{
                        width: `${width}%`
                      }}
                    />

                  </div>

                  <span className="mood-bar-count">
                    {mood.count}
                  </span>

                </div>

              )
            })}

          </div>

        </div>


        <div className="overall-reflection">

          <span>
            💡
          </span>

          <p>
            {getOverallReflection()}
          </p>

        </div>

      </section>


      {/* RECENT ENTRIES */}

      <section className="wellness-card history-card">

        <div className="section-heading">

          <div>

            <span className="section-kicker">
              JOURNAL HISTORY
            </span>

            <h2>
              Your recent check-ins
            </h2>

          </div>

          <span className="history-count">
            {studentEntries.length}
          </span>

        </div>


        {studentEntries.length === 0 ? (

          <div className="empty-wellness-history">

            <span>
              🌱
            </span>

            <h3>
              Your wellness journey starts here
            </h3>

            <p>
              Complete your first check-in and
              your history will appear here.
            </p>

          </div>

        ) : (

          <div className="history-list">

            {studentEntries
              .slice(0, 7)
              .map((entry) => (

                <div
                  className="history-item"
                  key={entry.id}
                >

                  <div className="history-mood">
                    {entry.moodEmoji}
                  </div>

                  <div className="history-content">

                    <div className="history-top">

                      <strong>
                        {entry.moodLabel}
                      </strong>

                      <span>
                        {entry.date}
                      </span>

                    </div>

                    <p>
                      {entry.journal
                        ? entry.journal
                        : 'No journal note for this check-in.'}
                    </p>

                  </div>

                </div>

              ))}

          </div>

        )}

      </section>


      {/* CLEAR TODAY */}

      {todayEntry && (

        <div className="wellness-reset-area">

          <button
            type="button"
            className="clear-today-btn"
            onClick={clearToday}
          >
            Clear Today's Check-In
          </button>

        </div>

      )}


      <p className="wellness-disclaimer">
        HiveX Wellness is a personal reflection
        space, not a medical or mental-health
        diagnosis service. If you are going
        through something serious, consider
        reaching out to someone you trust or
        a qualified professional.
      </p>

      {/* AUTH GATE MODAL */}
      <LoginRequiredModal
        isOpen={authModal.isOpen}
        onClose={() => setAuthModal({ isOpen: false, actionName: '' })}
        actionName={authModal.actionName}
      />

    </main>
  )
}

export default Wellness