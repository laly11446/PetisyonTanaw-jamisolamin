import { useState } from 'react'
import { api } from '../api.js'

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const d = await api.post('login.php', { username, password })
      onLogin(d.user)
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-split-container">
      <div className="login-card">
        {/* Left Welcome Panel */}
        <div className="login-left-panel">
          <h1>WELCOME</h1>
          <h3>PetisyonTanaw</h3>
          <p>
            Barangay Petition System. Connect with your community, create petitions, and collect verified signatures easily and transparently.
          </p>
        </div>

        {/* Right Form Panel */}
        <div className="login-right-panel">
          <h2>Sign in</h2>
          <p className="login-subtext">Enter your credentials to access your account</p>

          {error && <p className="error" style={{ marginBottom: '16px' }}>⚠ {error}</p>}

          <form onSubmit={handleSubmit}>
            <div className="login-input-group">
              <label>User Name</label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                autoComplete="username"
                required
                autoFocus
              />
            </div>

            <div className="login-input-group">
              <label>Password</label>
              <div className="pw-field">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="pw-show-btn"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? 'HIDE' : 'SHOW'}
                </button>
              </div>
            </div>

            <div className="login-options">
              <label className="checkbox-container">
                <input type="checkbox" /> Remember me
              </label>
            </div>

            <button type="submit" disabled={busy} className="login-submit-btn">
              {busy ? 'Logging in...' : 'Sign In'}
            </button>
          </form>

          {/* Demo accounts helper */}
          <div className="demo-accounts-box">
            <p style={{ margin: '0 0 6px 0', fontWeight: 'bold' }}>Demo Accounts (Password: demo@123)</p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" className="demo-chip" onClick={() => { setUsername('secretary'); setPassword('demo@123'); }}>Secretary</button>
              <button type="button" className="demo-chip" onClick={() => { setUsername('joseph'); setPassword('demo@123'); }}>Resident (Joseph)</button>
             
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}