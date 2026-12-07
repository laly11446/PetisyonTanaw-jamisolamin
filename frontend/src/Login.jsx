import { useState } from 'react'
import { api } from './api.js'
import { useContext } from './auth.jsx'

export default function Login() {
  const { login } = useContext(AuthContext)
  const [student_id, setStudent_id] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    
    try {
      await login(student_id.trim(), password)
      window.location.href = '/'
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="wrap">
      <h1>Login</h1>
      <form onSubmit={onSubmit}>
        <input
          value={student_id}
          onChange={(e) => setStudent_id(e.target.value)}
          placeholder="Student ID"
          required
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>
      {error && <p className="error">⚠ {error}</p>}
    </div>
  )
}