import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../services/api'
import { setLoggedInStudent } from '../utils/auth'
import './Login.css'

function Login() {
  const navigate = useNavigate()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleQuickFillDemo = () => {
    setIdentifier('student2@hivex.com')
    setPassword('HiveX@123')
    setError('')
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')

    const cleanIdentifier = identifier.trim().toLowerCase()
    const cleanPassword = password.trim()

    if (!cleanIdentifier || !cleanPassword) {
      setError('Please enter your College Email and Password.')
      return
    }

    try {
      setLoading(true)
      const data = await authApi.login({
        email: cleanIdentifier,
        password: cleanPassword
      })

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
        role: data.user.role || 'student'
      }

      setLoggedInStudent(student, data.token)

      if (student.role === 'super-admin') {
        navigate('/super-admin')
      } else if (student.role === 'club-admin') {
        navigate('/club-admin')
      } else {
        navigate('/')
      }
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
          <h1>Welcome to HiveX 🐝</h1>
          <p>Fergusson College Campus Directory & Student Hub</p>
        </div>

        {/* DEMO CREDENTIALS QUICK-FILL BOX */}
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
            • <strong>Email:</strong> <code>student2@hivex.com</code>
          </p>
          <p style={{ margin: '2px 0', color: '#78350F' }}>
            • <strong>Student ID / Roll No:</strong> <code>MCA002</code>
          </p>
          <p style={{ margin: '2px 0', color: '#78350F' }}>
            • <strong>Password:</strong> <code>HiveX@123</code>
          </p>
        </div>

        <form onSubmit={handleLogin} className="auth-form">
          <div className="auth-field">
            <label>College Email or Student ID / Roll Number</label>
            <input
              type="text"
              placeholder="e.g. student2@hivex.com"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="auth-field">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password (e.g. HiveX@123)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
          </div>

          {error && <div className="auth-error">⚠️ {error}</div>}

          <button type="submit" className="auth-submit-btn" disabled={loading}>
            {loading ? 'Signing In...' : 'Sign In to Campus ➔'}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            New Fergusson College student?{' '}
            <Link to="/register">Create Student Account</Link>
          </p>
        </div>
      </div>
    </main>
  )
}

export default Login