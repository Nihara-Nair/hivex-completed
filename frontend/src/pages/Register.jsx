import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../services/api'
import './Register.css'

function Register() {
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    rollNumber: '',
    course: '',
    year: '',
    division: '',
    password: '',
    confirmPassword: ''
  })

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  const handleRegister = async (e) => {
    e.preventDefault()

    setError('')
    setSuccess('')

    if (
      !formData.name ||
      !formData.email ||
      !formData.rollNumber ||
      !formData.course ||
      !formData.year ||
      !formData.division ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      setError('Please fill in all fields.')
      return
    }

    if (!formData.email.includes('@')) {
      setError('Please enter a valid college email.')
      return
    }

    if (formData.password.length < 6) {
      setError('Password must contain at least 6 characters.')
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    try {
      setLoading(true)
      await authApi.register({
        name: formData.name,
        email: formData.email,
        rollNumber: formData.rollNumber,
        course: formData.course,
        year: formData.year,
        division: formData.division,
        password: formData.password,
        graduationYear: '2027'
      })

      setSuccess('Account created successfully! Redirecting to login...')

      setTimeout(() => {
        navigate('/login')
      }, 1200)
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page register-page">
      <div className="auth-card register-card">

        <div className="auth-logo">
          <span>Hive</span>
          <strong>X</strong>
        </div>

        <div className="auth-heading">
          <h1>Student Registration 🐝</h1>
          <p>Create your HiveX campus account</p>
        </div>

        <form onSubmit={handleRegister} className="auth-form">

          <div className="auth-field">
            <label>Full Name</label>
            <input
              type="text"
              name="name"
              placeholder="Enter your full name"
              value={formData.name}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="auth-field">
            <label>College Email</label>
            <input
              type="email"
              name="email"
              placeholder="Enter your college email"
              value={formData.email}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="auth-field">
            <label>Roll Number</label>
            <input
              type="text"
              name="rollNumber"
              placeholder="Enter your roll number"
              value={formData.rollNumber}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="auth-row">

            <div className="auth-field">
              <label>Course</label>
              <input
                type="text"
                name="course"
                placeholder="e.g. MCA"
                value={formData.course}
                onChange={handleChange}
                disabled={loading}
              />
            </div>

            <div className="auth-field">
              <label>Year</label>
              <select
                name="year"
                value={formData.year}
                onChange={handleChange}
                disabled={loading}
              >
                <option value="">Select</option>
                <option value="First Year">First Year</option>
                <option value="Second Year">Second Year</option>
                <option value="Third Year">Third Year</option>
                <option value="Final Year">Final Year</option>
              </select>
            </div>

          </div>

          <div className="auth-field">
            <label>Division</label>
            <input
              type="text"
              name="division"
              placeholder="e.g. A"
              value={formData.division}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="auth-field">
            <label>Password</label>
            <input
              type="password"
              name="password"
              placeholder="Create a password"
              value={formData.password}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="auth-field">
            <label>Confirm Password</label>
            <input
              type="password"
              name="confirmPassword"
              placeholder="Re-enter your password"
              value={formData.confirmPassword}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          {error && (
            <div className="auth-error">
              ⚠️ {error}
            </div>
          )}

          {success && (
            <div className="auth-success">
              ✓ {success}
            </div>
          )}

          <button type="submit" className="auth-submit-btn" disabled={loading}>
            {loading ? 'Creating Account...' : 'Create HiveX Account'}
          </button>

        </form>

        <div className="auth-divider">
          <span>OR</span>
        </div>

        <p className="auth-switch">
          Already have an account?{' '}
          <Link to="/login">Login</Link>
        </p>

        <Link to="/" className="auth-home-link">
          ← Continue as guest
        </Link>

      </div>
    </main>
  )
}

export default Register