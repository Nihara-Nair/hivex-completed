import { Navigate, useLocation } from 'react-router-dom'
import { isUserLoggedIn, getLoggedInStudent } from '../utils/auth'

// Route guard: only lets users with one of the given roles open the page.
// (This is for UX only - the backend enforces the real permissions.)
function RequireRole({ roles, children }) {
  const location = useLocation()

  if (!isUserLoggedIn()) {
    const loginPath = location.pathname.startsWith('/super-admin')
      ? '/super-admin/login'
      : location.pathname.startsWith('/club-admin')
      ? '/club-admin/login'
      : '/login'
    return <Navigate to={loginPath} replace state={{ from: location.pathname }} />
  }

  const student = getLoggedInStudent()
  if (!roles.includes(student?.role)) {
    return <Navigate to="/" replace />
  }

  return children
}

export default RequireRole
