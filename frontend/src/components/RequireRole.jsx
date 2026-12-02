import { Navigate, useLocation } from 'react-router-dom'
import { isUserLoggedIn, getLoggedInStudent } from '../utils/auth'

// Route guard: only lets users with one of the given roles open the page.
// (This is for UX only - the backend enforces the real permissions.)
function RequireRole({ roles, children }) {
  const location = useLocation()

  if (!isUserLoggedIn()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  const student = getLoggedInStudent()
  if (!roles.includes(student?.role)) {
    return <Navigate to="/" replace />
  }

  return children
}

export default RequireRole
