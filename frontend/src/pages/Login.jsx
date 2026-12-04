import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../services/api'
import { setLoggedInStudent } from '../utils/auth'
import './Login.css'

const PORTAL_META = {
  student: {
    title: 'Welcome to HiveX 🐝',
    subtitle: 'Student Portal Login • Fergusson College',
    inputLabel: 'College Email or Student ID / Roll Number',
    placeholder: 'e.g. student@hivex.com or CS001',
    buttonText: 'Sign In to Student Portal ➔',
    redirect: '/'
  },
  'club-admin': {
    title: 'Club Admin Portal 🛡️',
    subtitle: 'Sign in with your assigned Club Admin account',
    inputLabel: 'Club Admin Email',
    placeholder: 'e.g. basketball.admin@hivex.com',
    buttonText: 'Sign In to Club Admin Portal ➔',
    redirect: '/club-admin'
  },
  'super-admin': {
    title: 'Super Admin Portal 👑',
    subtitle: 'Master System Administration Login',
    inputLabel: 'Super Admin Email',
    placeholder: 'e.g. admin@hivex.com',
    buttonText: 'Sign In to Super Admin Portal ➔',
    redirect: '/super-admin'
  }
}

function Login({ portal = 'student' }) {
  const navigate = useNavigate()
  const meta = PORTAL_META[portal] || PORTAL_META.student

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setIdentifier('')
    setPassword('')
    setError('')
  }, [portal])

  const handleQuickFillDemo = () => {
    setIdentifier('student@hivex.com')
    setPassword('HiveX@123')
    setError('')
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')

    const cleanIdentifier = identifier.trim().toLowerCase()
    const cleanPassword = password.trim()

    if (!cleanIdentifier || !cleanPassword) {
      setError('Please enter your Email and Password.')
      return
    }

    try {
      setLoading(true)
      const data = await authApi.login({
        email: cleanIdentifier,
        password: cleanPassword
      })

      const role = data.user.role || 'student'

      if (portal === 'super-admin' && role !== 'super-admin') {
        setError('Access denied. Please sign in with a Super Admin account.')
        return
      }
      if (portal === 'club-admin' && role !== 'club-admin') {
        setError('Access denied. Please sign in with a Club Admin account.')
        return
      }
      if (portal === 'student' && role !== 'student') {
        setError(
          role === 'super-admin'
            ? 'This is a Super Admin account. Please use the Super Admin Login page below.'
            : 'This is a Club Admin account. Please use the Club Admin Login page below.'
        )
        return
      }

      const student = {
        id: data.user.id || data.user._id,
        _id: data.user.id || data.user._id,
        name: data.user.name,
        email: data.user.email,
        username: data.user.email.split('@')[0],
        rollNumber: data.user.rollNumber || '',
        course: data.user.course || '',
        year: data.user.year || '',
        division: data.user.division || '',
        graduationYear: data.user.graduationYear || '2027',
        profileImage: data.user.profileImage || '',
        bio: data.user.bio || '',
        role
      }

      setLoggedInStudent(student, data.token)
      navigate(meta.redirect)
    } catch (err) {
      setError(err.message || 'Invalid credentials. Check your Email and Password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <span>Hive</span>
          <strong>X</strong>
        </div>

        <div className="auth-heading">
          <h1>{meta.title}</h1>
          <p>{meta.subtitle}</p>
        </div>

        {/* DEMO CREDENTIALS QUICK-FILL BOX (Student login only) */}
        {portal === 'student' && (
          <div
            style={{
              background: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)',
              border: '2px solid #D97706',
              borderRadius: 'var(--radius-md)',
              padding: '12px 14px',
              marginBottom: '16px',
              boxShadow: '2.5px 2.5px 0px #D97706',
              fontSize: '12.5px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontWeight: '800', color: '#92400E' }}>
                🔑 DUMMY STUDENT CREDENTIALS:
              </span>
              <button
                type="button"
                onClick={handleQuickFillDemo}
                style={{
                  background: '#92400E',
                  color: 'white',
                  padding: '3px 10px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: '800',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                ⚡ Quick Fill
              </button>
            </div>
            <p style={{ margin: '2px 0', color: '#78350F' }}>
              • <strong>Email:</strong> <code>student@hivex.com</code>
            </p>
            <p style={{ margin: '2px 0', color: '#78350F' }}>
              • <strong>Student ID / Roll No:</strong> <code>CS001</code>
            </p>
            <p style={{ margin: '2px 0', color: '#78350F' }}>
              • <strong>Password:</strong> <code>HiveX@123</code>
            </p>
          </div>
        )}

        <form onSubmit={handleLogin} className="auth-form">
          <div className="auth-field">
            <label>{meta.inputLabel}</label>
            <input
              type="text"
              placeholder={meta.placeholder}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="auth-field">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
          </div>

          {error && <div className="auth-error">⚠️ {error}</div>}

          <button type="submit" className="auth-submit-btn" disabled={loading}>
            {loading ? 'Signing In...' : meta.buttonText}
          </button>
        </form>

        <div className="auth-footer">
          {portal === 'student' && (
            <p style={{ marginBottom: '8px' }}>
              New Fergusson College student?{' '}
              <Link to="/register">Create Student Account</Link>
            </p>
          )}
          <p style={{ fontSize: '12.5px' }}>
            {portal !== 'student' && (
              <>
                <Link to="/login">Student Login</Link>
                {' • '}
              </>
            )}
            {portal !== 'club-admin' && (
              <>
                <Link to="/club-admin/login">Club Admin Login</Link>
                {portal !== 'super-admin' ? ' • ' : ''}
              </>
            )}
            {portal !== 'super-admin' && (
              <Link to="/super-admin/login">Super Admin Login</Link>
            )}
          </p>
        </div>
      </div>
    </main>
  )
}

export default Login