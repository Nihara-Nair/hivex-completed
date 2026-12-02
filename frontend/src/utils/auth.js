// Authentication and Student Session Utilities for HiveX
import { getToken, setToken, removeToken } from '../services/api'

export const isUserLoggedIn = () => {
  try {
    const token = getToken()
    const student = localStorage.getItem('hivex-current-student')
    const isAuth = localStorage.getItem('hivex-authenticated') === 'true'
    return (!!token || isAuth) && !!student
  } catch {
    return false
  }
}

export const getLoggedInStudent = () => {
  try {
    const data = localStorage.getItem('hivex-current-student')
    if (data) {
      return JSON.parse(data)
    }
  } catch (err) {
    console.error('Error reading current student session:', err)
  }
  return null
}

export const setLoggedInStudent = (student, token = null) => {
  try {
    if (student) {
      localStorage.setItem('hivex-current-student', JSON.stringify(student))
      localStorage.setItem('hivex-authenticated', 'true')
    }
    if (token) {
      setToken(token)
    }
    window.dispatchEvent(new Event('hivex-auth-change'))
  } catch (err) {
    console.error('Error setting student session:', err)
  }
}

export const logoutStudent = () => {
  try {
    localStorage.removeItem('hivex-authenticated')
    localStorage.removeItem('hivex-current-student')
    removeToken()
    window.dispatchEvent(new Event('hivex-auth-change'))
  } catch (err) {
    console.error('Error logging out:', err)
  }
}

export const onAuthStateChange = (callback) => {
  const handler = () => {
    callback(isUserLoggedIn(), getLoggedInStudent())
  }
  window.addEventListener('hivex-auth-change', handler)
  window.addEventListener('storage', handler)
  return () => {
    window.removeEventListener('hivex-auth-change', handler)
    window.removeEventListener('storage', handler)
  }
}
