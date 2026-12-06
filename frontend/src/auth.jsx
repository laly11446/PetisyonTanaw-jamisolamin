import { useState, useEffect } from 'react'
import { api } from './api.js'

const AuthContext = React.createContext(null)

export default function AuthContextProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('login.php')
      .then(d => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const login = async (username, password) => {
    const d = await api.post('login.php', { username, password })
    setUser(d.user)
    return d.user
  }

  const logout = async () => {
    await api.del('login.php')
    setUser(null)
  }

  if (loading) return null

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = React.useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthContextProvider')
  return ctx
}