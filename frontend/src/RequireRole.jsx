import { useContext } from 'react'
import { AuthContext } from './auth.jsx'
import { Navigate } from 'react-router-dom'

export function RequireRole({ role, exact = false }) {
  const { user } = useContext(AuthContext)
  
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== role) return <Navigate to="/" replace />
  
  return exact ? <>{props.children}</> : <>{props.children}</>
}