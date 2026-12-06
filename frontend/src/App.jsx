
import { useEffect, useState } from 'react'
import { api } from './api.js'
import Secretary from './pages/Secretary.jsx'
import DateBadge from './DateBadge.jsx'

const isStaging = window.location.hostname.includes('-dev.')

// MINI MAP COMPONENT
function PetitionMap({ location }) {
  return (
    <div style={{
      marginTop: '10px',
      borderRadius: '8px',
      overflow: 'hidden',
      border: '1px solid #e2e8f0'
    }}>
      <iframe
        title={location}
        width="100%"
        height="150"
        style={{ border: 0 }}
        loading="lazy"
        src={`https://maps.google.com/maps?q=${encodeURIComponent(location + ', Philippines')}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
      />
    </div>
  )
}

// PETITION IMAGE
const getPetitionImage = (title = '') => {
  const value = title.toLowerCase()

  if (value.includes('streetlight') || value.includes('street light')) {
    return 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=500&q=85'
  }

  if (value.includes('speed bump') || value.includes('road')) {
    return 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=500&q=85'
  }

  if (value.includes('park') || value.includes('clean')) {
    return 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=500&q=85'
  }

  if (value.includes('basketball') || value.includes('court')) {
    return 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=500&q=85'
  }

  return 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=500&q=85'
}

export default function App() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)

  const [view, setView] = useState('dashboard')
  const [tab, setTab] = useState('all')

  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [openMapId, setOpenMapId] = useState(null)

  // LOGIN STATES
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loginErr, setLoginErr] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)

  // DATA STATES
  const [petitions, setPetitions] = useState([])
  const [updates, setUpdates] = useState([])
  const [pendingResidents, setPendingResidents] = useState([])
  const [residentsList, setResidentsList] = useState([])
  const [totalResidents, setTotalResidents] = useState(null)

  const [mySigs, setMySigs] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  // CREATE PETITION FORM
  const [form, setForm] = useState({
    title: '',
    desc: '',
    loc: '',
    thresh: ''
  })

  // CHECK LOGIN SESSION
  useEffect(() => {
    api.get('login.php')
      .then(d => {
        setUser(d.user || null)

        if (d.user) {
          loadData(d.user)
        }
      })
      .catch(() => setUser(null))
      .finally(() => setChecking(false))
  }, [])

  // LOAD SYSTEM DATA
  async function loadData(currentUser = user) {
    setLoading(true)
    setError('')

    try {
      const [petRes, updRes] = await Promise.all([
        api.get('petitions.php'),
        api.get('status_update.php')
      ])

      const list = petRes.petitions || []

      setPetitions(list)
      setUpdates(updRes.updates || [])

      // LOAD SIGNATURES
      const sigs = {}

      for (const p of list) {
        try {
          const sigData = await api.get(
            `signature.php?petition_id=${p.id}`
          )

          sigs[p.id] = sigData.i_signed
        } catch {
          sigs[p.id] = false
        }
      }

      setMySigs(sigs)

      // SECRETARY-ONLY RESIDENT INFORMATION
      if (currentUser?.role === 'secretary') {
        try {
          const userRes = await api.get('users.php')

          const pending = userRes.pending_residents || []

          const allResidents =
            userRes.residents ||
            userRes.users ||
            pending

          setPendingResidents(pending)
          setResidentsList(allResidents)

          const total =
            userRes.total_residents ??
            userRes.total ??
            (
              userRes.residents || userRes.users
                ? allResidents.length
                : null
            )

          setTotalResidents(
            total === null ? null : Number(total)
          )
        } catch {
          setPendingResidents([])
          setResidentsList([])
          setTotalResidents(null)
        }
      }

    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  // LOGIN
  async function handleLogin(e) {
    e.preventDefault()

    setLoginErr('')
    setLoginBusy(true)

    try {
      const d = await api.post('login.php', {
        username,
        password
      })

      setUser(d.user)
      loadData(d.user)

    } catch (err) {
      setLoginErr(err.message)
    } finally {
      setLoginBusy(false)
    }
  }

  // LOGOUT
  async function doLogout() {
    try {
      await api.del('login.php')
    } catch {}

    setUser(null)
    setPetitions([])
    setMySigs({})
    setView('dashboard')
  }

  // CREATE PETITION
  async function handleCreate(e) {
    e.preventDefault()

    setError('')

    const t = parseInt(form.thresh, 10)

    if (
      !form.title ||
      !form.desc ||
      !form.loc ||
      !t ||
      t < 1
    ) {
      setError(
        'All fields are required and threshold must be at least 1.'
      )
      return
    }

    try {
      await api.post('petitions.php', {
        title: form.title,
        description: form.desc,
        location: form.loc,
        signature_threshold: t
      })

      setForm({
        title: '',
        desc: '',
        loc: '',
        thresh: ''
      })

      loadData()

    } catch (e) {
      setError(e.message)
    }
  }

  // DELETE PETITION
  async function deletePetition(id, name) {
    if (!confirm(`Delete "${name}"?`)) return

    try {
      await api.del(`petitions.php?id=${id}`)
      loadData()
    } catch (e) {
      setError(e.message)
    }
  }

  // SIGN OR WITHDRAW PETITION
  async function toggleSign(id, isSigned) {
    try {
      if (isSigned) {
        await api.del(`signature.php?petition_id=${id}`)
      } else {
        await api.post('signature.php', {
          petition_id: id
        })
      }

      loadData()

    } catch (e) {
      alert(e.message)
    }
  }

  // PETITION FILTERS
  const myPetitions = petitions.filter(
    p => Number(p.resident_id) === Number(user?.id)
  )

  const signedPetitions = petitions.filter(
    p => mySigs[p.id] === true
  )

  const approvedPetitions = petitions.filter(
    p =>
      p.status === 'approved' ||
      p.status === 'forwarded'
  )

  const filtered = petitions.filter(p => {
    const match =
      (p.title || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.location || '').toLowerCase().includes(search.toLowerCase())

    if (!match) return false

    if (tab === 'mine') {
      return Number(p.resident_id) === Number(user.id)
    }

    if (tab === 'signed') {
      return mySigs[p.id] === true
    }

    return true
  })

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / 20)
  )

  const safePage = Math.min(page, totalPages)

  const paginated = filtered.slice(
    (safePage - 1) * 20,
    safePage * 20
  )

  // USER INITIALS
  const getInitials = (name) => {
    return name
      ? name.split(' ')
          .map(n => n[0])
          .join('')
          .toUpperCase()
          .substring(0, 2)
      : 'JG'
  }

  // LOADING SCREEN
  if (checking) {
    return (
      <div className="wrap">
        <p className="muted">Loading...</p>
      </div>
    )
  }

  // LOGIN SCREEN
  if (!user) {
    return (
      <div className="login-wrapper">
        <div className="login-card">

          <h1>PetisyonTanaw</h1>

          <p className="muted">
            Barangay Petitions System
          </p>

          {loginErr && (
            <p
              className="error"
              style={{ marginBottom: '16px' }}
            >
              ⚠ {loginErr}
            </p>
          )}

          <form
            onSubmit={handleLogin}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '14px'
            }}
          >

            <input
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Username"
              required
              autoFocus
            />

            <div
              className="pw-field"
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center'
              }}
            >

              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Password"
                required
                style={{
                  width: '100%',
                  paddingRight: '40px'
                }}
              />

              <button
                type="button"
                className={`pw-toggle ${
                  showPassword ? 'hide-icon' : 'show-icon'
                }`}
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer'
                }}
              />

            </div>

            <button
              type="submit"
              disabled={loginBusy}
              style={{
                background: 'var(--primary)',
                color: 'white',
                padding: '12px',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {loginBusy ? 'Logging in...' : 'Login'}
            </button>

          </form>

          <div
            className="muted"
            style={{
              marginTop: '24px',
              fontSize: '12px',
              borderTop: '1px solid #eee',
              paddingTop: '12px',
              textAlign: 'left'
            }}
          >
            <strong>
              Demo Accounts (Password: demo@123):
            </strong>
            <br />
            Resident: <code>joseph</code> |
            Secretary: <code>secretary</code>
          </div>

        </div>
      </div>
    )
  }

  return (
    <div className="dashboard-layout">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="sidebar-logo">
          <h2>PetisyonTanaw</h2>
          <p>Barangay Petitions</p>
        </div>

        <nav className="sidebar-nav">

          {/* DASHBOARD */}
          <div
            className={`nav-item ${
              view === 'dashboard' ? 'active' : ''
            }`}
            onClick={() => setView('dashboard')}
          >
            <span className="nav-icon">⌂</span>
            Dashboard
          </div>

          {/* SECRETARY NAVIGATION */}
          {user.role === 'secretary' ? (
            <>

              <div
                className={`nav-item ${
                  view === 'petitions' ? 'active' : ''
                }`}
                onClick={() => setView('petitions')}
              >
                <span className="nav-icon">▤</span>
                All Petitions
              </div>

              <div
                className={`nav-item ${
                  view === 'residents' ? 'active' : ''
                }`}
                onClick={() => setView('residents')}
              >
                <span className="nav-icon">♟</span>
                Residents
              </div>

              {/* RESTORED SECRETARY TOOLS */}
              <div
                className={`nav-item ${
                  view === 'secretary' ? 'active' : ''
                }`}
                onClick={() => setView('secretary')}
              >
                <span className="nav-icon">⚙</span>
                Secretary Tools
              </div>

              <div
                className={`nav-item ${
                  view === 'notifications' ? 'active' : ''
                }`}
                onClick={() => setView('notifications')}
              >
                <span className="nav-icon">♟</span>
                Notifications
              </div>

            </>
          ) : (

            /* RESIDENT NAVIGATION */
            <>

              <div
                className={`nav-item ${
                  view === 'petitions' ? 'active' : ''
                }`}
                onClick={() => setView('petitions')}
              >
                <span className="nav-icon">▤</span>
                All Petitions
              </div>

              <div
                className={`nav-item ${
                  view === 'mine' ? 'active' : ''
                }`}
                onClick={() => setView('mine')}
              >
                <span className="nav-icon">＋</span>
                Created by Me
              </div>

              <div
                className={`nav-item ${
                  view === 'signed' ? 'active' : ''
                }`}
                onClick={() => setView('signed')}
              >
                <span className="nav-icon">✓</span>
                Signed by Me
              </div>

              <div
                className={`nav-item ${
                  view === 'profile' ? 'active' : ''
                }`}
                onClick={() => setView('profile')}
              >
                <span className="nav-icon">♟</span>
                My Profile
              </div>

              <div
                className={`nav-item ${
                  view === 'notifications' ? 'active' : ''
                }`}
                onClick={() => setView('notifications')}
              >
                <span className="nav-icon">♟</span>
                Notifications
              </div>

            </>
          )}

        </nav>

        <div className="sidebar-footer">
          <p>
            Together for a<br />
            Better Barangay
          </p>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        {/* TOP HEADER */}
        <header className="top-header">

          <div className="profile-dropdown-container">

            <div
              className="profile-trigger"
              onClick={() => setDropdownOpen(!dropdownOpen)}
            >

              <div className="avatar">
                {getInitials(user.full_name)}
              </div>

              <div className="profile-info">
                <span className="profile-name">
                  {user.full_name}
                </span>

                <span className="profile-role">
                  {user.role === 'secretary'
                    ? 'Barangay Secretary'
                    : 'Resident'}
                </span>
              </div>

              <span>▼</span>

            </div>

            {dropdownOpen && (
              <div className="dropdown-menu">

                <span
                  className="dropdown-item"
                  onClick={() => {
                    setView('profile')
                    setDropdownOpen(false)
                  }}
                >
                  My Profile
                </span>

                <span
                  className="dropdown-item danger"
                  onClick={doLogout}
                >
                  Logout
                </span>

              </div>
            )}

          </div>

        </header>

        {error && (
          <p className="error">⚠ {error}</p>
        )}

        {/* UNVERIFIED RESIDENT WARNING */}
        {user.role === 'resident' &&
          Number(user.is_verified) === 0 && (
            <div
              className="staging"
              style={{
                background: '#ffebee',
                color: '#c62828',
                padding: '12px',
                borderRadius: '8px',
                marginBottom: '20px'
              }}
            >
              ⏳ Your account is pending verification by the
              Barangay Secretary. Creating and signing petitions
              are locked until verified.
            </div>
          )}

        {/* RESIDENT DASHBOARD */}
        {view === 'dashboard' && user.role === 'resident' && (
          <>

            <section className="welcome-banner">
              <div className="welcome-copy">

                <p className="eyebrow">
                  PETISYONTANAW · BARANGAY PETITIONS
                </p>

                <h1>
                  Welcome back, {user.full_name.split(' ')[0]}!
                </h1>

                <p>
                  Let's work together for a better and more
                  progressive barangay.
                </p>

                <span className="welcome-underline" />

              </div>
            </section>

            {/* RESIDENT STATISTICS */}
            <section
              className="stats-grid"
              aria-label="Petition statistics"
            >

              <article className="stat-card">
                <div className="stat-icon">▤</div>
                <div className="stat-info">
                  <h3>{myPetitions.length}</h3>
                  <p>Total Petitions Created</p>
                </div>
              </article>

              <article className="stat-card">
                <div className="stat-icon">✓</div>
                <div className="stat-info">
                  <h3>
                    {Object.values(mySigs).filter(Boolean).length}
                  </h3>
                  <p>Petitions Signed</p>
                </div>
              </article>

              <article className="stat-card">
                <div className="stat-icon">◆</div>
                <div className="stat-info">
                  <h3>{approvedPetitions.length}</h3>
                  <p>Approved / Forwarded</p>
                </div>
              </article>

            </section>

            {/* RESIDENT CONTENT */}
            <section className="content-grid">

              <div className="card latest-card">

                <div className="card-header">
                  <h3>
                    <span className="section-icon">◈</span>
                    Latest Petitions
                  </h3>

                  <button
                    className="text-link"
                    onClick={() => setView('petitions')}
                  >
                    View All <span>→</span>
                  </button>
                </div>

                {petitions.length === 0 && (
                  <p className="empty-state">
                    There are no petitions to display yet.
                  </p>
                )}

                {petitions.slice(0, 3).map(p => {

                  const threshold =
                    Number(p.signature_threshold) || 0

                  const signatures =
                    Number(p.total_signatures) || 0

                  const perc = threshold > 0
                    ? Math.min(
                        100,
                        Math.round((signatures / threshold) * 100)
                      )
                    : 0

                  const isSigned = Boolean(mySigs[p.id])

                  return (
                    <article
                      key={p.id}
                      className="petition-preview"
                    >

                      <img
                        className="petition-thumb"
                        src={getPetitionImage(p.title)}
                        alt=""
                        loading="lazy"
                      />

                      <div className="petition-preview-details">

                        <div className="petition-title-line">

                          <h4>{p.title}</h4>

                          <span
                            className={`badge ${
                              String(p.status || '').toLowerCase()
                            }`}
                          >
                            {String(p.status || 'open').replaceAll('_', ' ')}
                          </span>

                        </div>

                        <p className="petition-description">
                          {p.description}
                        </p>

                        <div className="petition-meta">
                          <span>⌖ {p.location}</span>
                          <span>
                            ▦ <DateBadge dateString={p.created_at} />
                          </span>
                        </div>

                        <button
                          className="map-link"
                          onClick={() =>
                            setOpenMapId(
                              openMapId === p.id ? null : p.id
                            )
                          }
                        >
                          {openMapId === p.id
                            ? 'Hide location map'
                            : 'View on map'}
                        </button>

                        {openMapId === p.id && (
                          <PetitionMap location={p.location} />
                        )}

                      </div>

                      <div className="petition-progress-area">

                        <span
                          className={`status-pill ${
                            String(p.status || 'open').toLowerCase()
                          }`}
                        >
                          <i />
                          {String(p.status || 'open').replaceAll('_', ' ')}
                        </span>

                        <div className="progress-label">
                          <span>
                            {signatures} / {threshold} signatures
                          </span>
                          <strong>{perc}%</strong>
                        </div>

                        <div className="progress-track">
                          <div
                            className="progress-value"
                            style={{ width: `${perc}%` }}
                          />
                        </div>

                        {user.role === 'resident' &&
                          Number(user.is_verified) === 1 &&
                          p.status === 'open' && (

                            <button
                              className={`btn-details ${
                                isSigned ? 'btn-withdraw' : ''
                              }`}
                              onClick={() =>
                                toggleSign(p.id, isSigned)
                              }
                            >
                              {isSigned ? 'Withdraw' : 'Sign Petition'}
                            </button>

                          )}

                      </div>

                    </article>
                  )
                })}

              </div>

              {/* RESIDENT RIGHT COLUMN */}
              <div className="dashboard-right-column">

                <section className="card side-card">

                  <div className="card-header">
                    <h3>
                      <span className="section-icon">♟</span>
                      Notifications
                    </h3>

                    <button
                      className="text-link"
                      onClick={() => setView('notifications')}
                    >
                      View All <span>→</span>
                    </button>
                  </div>

                  <div className="notification-list">

                    {Number(user.is_verified) === 1 && (
                      <div className="notification-row">
                        <span className="notification-symbol success">
                          ✓
                        </span>

                        <div>
                          <strong>
                            Account verified successfully.
                          </strong>
                          <p>
                            Your resident account is fully active.
                          </p>
                        </div>
                      </div>
                    )}

                    {updates.slice(0, 2).map(u => (
                      <div
                        key={u.id}
                        className="notification-row"
                      >
                        <span className="notification-symbol info">
                          i
                        </span>

                        <div>
                          <strong>
                            Petition #{u.petition_id} updated
                          </strong>

                          <p>{u.message}</p>

                          <small>
                            <DateBadge dateString={u.created_at} />
                          </small>
                        </div>
                      </div>
                    ))}

                    {updates.length === 0 &&
                      Number(user.is_verified) !== 1 && (
                        <p className="empty-state">
                          No notifications yet.
                        </p>
                      )}

                  </div>

                </section>

                {/* MY ACTIVITY */}
                <section className="card side-card activity-card">

                  <div className="card-header">
                    <h3>
                      <span className="section-icon">▥</span>
                      My Activity
                    </h3>
                  </div>

                  <div className="activity-list">

                    <div className="activity-row">
                      <span>▤</span>
                      Created {myPetitions.length} petitions
                    </div>

                    <div className="activity-row">
                      <span>✓</span>
                      Signed {Object.values(mySigs).filter(Boolean).length} petitions
                    </div>

                    <div className="activity-row">
                      <span>✓</span>
                      {approvedPetitions.length} approved / forwarded petitions
                    </div>

                  </div>

                </section>

              </div>

            </section>

            {/* BRAND FOOTER */}
            <section className="brand-footer">

              <div className="brand-mark">🤝</div>

              <div>
                <h2>PetisyonTanaw</h2>
                <p>
                  A more responsive and participative barangay for everyone.
                </p>
              </div>

              <div className="brand-landscape" aria-hidden="true">
                ⌂　♜　⌂
              </div>

            </section>

          </>
        )}

        {/* SECRETARY DASHBOARD */}
        {view === 'dashboard' && user.role === 'secretary' && (
          <>

            <section className="welcome-banner secretary-welcome">
              <div className="welcome-copy">

                <h1>Welcome back, Ma’am Secretary!</h1>

                <p>
                  Here’s what’s happening in PetisyonTanaw today.
                </p>

                <span className="welcome-underline" />

              </div>
            </section>

            {/* SECRETARY STATISTICS */}
            <section
              className="stats-grid secretary-stats"
              aria-label="Barangay petition statistics"
            >

              <article className="stat-card">
                <div className="stat-icon">▤</div>
                <div className="stat-info">
                  <h3>{petitions.length}</h3>
                  <p>Total Petitions</p>
                </div>
              </article>

              <article className="stat-card">
                <div className="stat-icon">◷</div>
                <div className="stat-info">
                  <h3>{pendingResidents.length}</h3>
                  <p>Pending Approval</p>
                </div>
              </article>

              <article className="stat-card">
                <div className="stat-icon">✓</div>
                <div className="stat-info">
                  <h3>{approvedPetitions.length}</h3>
                  <p>Approved Petitions</p>
                </div>
              </article>

              <article className="stat-card">
                <div className="stat-icon">♟</div>
                <div className="stat-info">
                  <h3>
                    {totalResidents === null ? '—' : totalResidents}
                  </h3>
                  <p>Total Residents</p>
                </div>
              </article>

            </section>

            {/* SECRETARY CONTENT */}
            <section className="content-grid secretary-content-grid">

              <section className="card secretary-recent-card">

                <div className="card-header">

                  <h3>
                    <span className="section-icon">◈</span>
                    Recent Petitions
                  </h3>

                  <button
                    className="text-link"
                    onClick={() => setView('petitions')}
                  >
                    View All →
                  </button>

                </div>

                {petitions.length === 0 && (
                  <p className="empty-state">
                    There are no petitions to display yet.
                  </p>
                )}

                {petitions.slice(0, 3).map(p => {

                  const status =
                    String(p.status || 'open').toLowerCase()

                  return (
                    <article
                      className="secretary-petition-row"
                      key={p.id}
                    >

                      <img
                        className="petition-thumb"
                        src={getPetitionImage(p.title)}
                        alt=""
                        loading="lazy"
                      />

                      <div className="secretary-petition-info">

                        <h4>{p.title}</h4>
                        <p>{p.description}</p>

                        <div className="petition-meta">
                          <span>⌖ {p.location}</span>
                          <span>
                            ▦ <DateBadge dateString={p.created_at} />
                          </span>
                        </div>

                      </div>

                      <div className="secretary-petition-actions">

                        <span className={`status-pill ${status}`}>
                          <i />
                          {status.replaceAll('_', ' ')}
                        </span>

                        <button
                          className="btn-details"
                          onClick={() => setView('petitions')}
                        >
                          View Details
                        </button>

                      </div>

                    </article>
                  )
                })}

              </section>

              <div className="dashboard-right-column">

                {/* PENDING APPROVALS */}
                <section className="card side-card pending-approvals-card">

                  <div className="card-header">

                    <h3>
                      <span className="section-icon">✓</span>
                      Pending Approvals ({pendingResidents.length})
                    </h3>

                    <button
                      className="text-link"
                      onClick={() => setView('secretary')}
                    >
                      View All →
                    </button>

                  </div>

                  {pendingResidents.slice(0, 3).map(r => (
                    <div
                      className="pending-resident-row"
                      key={r.id}
                    >

                      <div className="resident-avatar">
                        {getInitials(r.full_name)}
                      </div>

                      <div className="pending-resident-info">
                        <strong>{r.full_name}</strong>
                        <span>Resident Account</span>
                      </div>

                      <button
                        className="btn-details"
                        onClick={async () => {
                          try {
                            await api.post('users.php', {
                              resident_id: r.id
                            })

                            await loadData()
                          } catch (e) {
                            setError(e.message)
                          }
                        }}
                      >
                        Approve
                      </button>

                    </div>
                  ))}

                  {pendingResidents.length === 0 && (
                    <p className="empty-state">
                      There are no pending resident approvals.
                    </p>
                  )}

                </section>

                {/* RECENT UPDATES */}
                <section className="card side-card secretary-updates-card">

                  <div className="card-header">

                    <h3>
                      <span className="section-icon">♟</span>
                      Recent Updates
                    </h3>

                    <button
                      className="text-link"
                      onClick={() => setView('notifications')}
                    >
                      View All →
                    </button>

                  </div>

                  {updates.slice(0, 3).map((u, index) => (

                    <div
                      className="secretary-update-row"
                      key={u.id}
                    >

                      <span className={`update-icon update-${index}`}>
                        {index === 0
                          ? '✓'
                          : index === 1
                            ? 'i'
                            : '!'}
                      </span>

                      <div>

                        <strong>
                          Petition “{u.petition_title || `#${u.petition_id}`}” updated
                        </strong>

                        <p>{u.message}</p>

                        <small>
                          <DateBadge dateString={u.created_at} />
                        </small>

                      </div>

                    </div>

                  ))}

                  {updates.length === 0 && (
                    <p className="empty-state">
                      No recent updates available.
                    </p>
                  )}

                </section>

              </div>

            </section>

          </>
        )}

        {/* SECRETARY RESIDENTS DIRECTORY */}
        {view === 'residents' && user.role === 'secretary' && (

          <section className="card secretary-page-card">

            <div className="card-header">

              <div>
                <h2>Residents</h2>

                <p className="muted">
                  Resident accounts returned by the system.
                </p>
              </div>

              <span className="count-chip">
                {residentsList.length} records
              </span>

            </div>

            {residentsList.length ? (

              residentsList.map(r => (

                <div
                  className="resident-directory-row"
                  key={r.id}
                >

                  <div className="resident-avatar">
                    {getInitials(r.full_name)}
                  </div>

                  <div className="pending-resident-info">

                    <strong>{r.full_name}</strong>

                    <span>
                      @{r.username || 'resident'}
                    </span>

                  </div>

                  <span
                    className={`badge ${
                      Number(r.is_verified) === 1
                        ? 'active'
                        : 'pending'
                    }`}
                  >
                    {Number(r.is_verified) === 1
                      ? 'Verified'
                      : 'Pending'}
                  </span>

                </div>

              ))

            ) : (

              <p className="empty-state">
                The residents endpoint did not return a resident
                directory. You can review accounts awaiting
                verification under Secretary Tools.
              </p>

            )}

          </section>

        )}

        {/* RESTORED SECRETARY TOOLS */}
        {view === 'secretary' && user.role === 'secretary' && (

          <section className="card secretary-tools-page">

            <Secretary />

          </section>

        )}

        {/* ALL PETITIONS / CREATED BY ME / SIGNED BY ME */}
        {(view === 'petitions' ||
          (user.role === 'resident' &&
            (view === 'mine' || view === 'signed'))) && (

          <div className="card">

            <h2>
              {view === 'mine'
                ? 'Created by Me'
                : view === 'signed'
                  ? 'Signed by Me'
                  : 'All Petitions'}
            </h2>

            {/* CREATE PETITION */}
            {user.role === 'resident' &&
              Number(user.is_verified) === 1 &&
              view === 'mine' && (

                <form
                  onSubmit={handleCreate}
                  className="row"
                  style={{
                    marginBottom: '20px',
                    flexWrap: 'wrap'
                  }}
                >

                  <input
                    placeholder="Title"
                    value={form.title}
                    onChange={e =>
                      setForm({
                        ...form,
                        title: e.target.value
                      })
                    }
                    required
                  />

                  <input
                    placeholder="Location"
                    value={form.loc}
                    onChange={e =>
                      setForm({
                        ...form,
                        loc: e.target.value
                      })
                    }
                    required
                  />

                  <input
                    type="number"
                    placeholder="Threshold"
                    value={form.thresh}
                    onChange={e =>
                      setForm({
                        ...form,
                        thresh: e.target.value
                      })
                    }
                    required
                  />

                  <input
                    placeholder="Description"
                    style={{ flex: '1 0 100%' }}
                    value={form.desc}
                    onChange={e =>
                      setForm({
                        ...form,
                        desc: e.target.value
                      })
                    }
                    required
                  />

                  <button
                    type="submit"
                    className="btn-details"
                    style={{ padding: '10px 20px' }}
                  >
                    Create Petition
                  </button>

                </form>

              )}

            {/* SEARCH */}
            <input
              placeholder="Search petitions..."
              style={{
                width: '100%',
                marginBottom: '16px',
                padding: '10px',
                boxSizing: 'border-box'
              }}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

            {/* PETITION LIST */}
            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: 0
              }}
            >

              {(view === 'mine'
                ? myPetitions
                : view === 'signed'
                  ? signedPetitions
                  : petitions
              )
                .filter(p =>
                  (p.title || '').toLowerCase().includes(search.toLowerCase())
                )
                .map(p => {

                  const perc = p.signature_threshold > 0
                    ? Math.min(
                        100,
                        Math.round(
                          (p.total_signatures / p.signature_threshold) * 100
                        )
                      )
                    : 0

                  const isSigned = mySigs[p.id]

                  const isOwner =
                    Number(p.resident_id) === Number(user.id)

                  return (

                    <li
                      key={p.id}
                      className="petition-item-card"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'stretch'
                      }}
                    >

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start'
                        }}
                      >

                        <div className="petition-details">

                          <h4>
                            {p.title}{' '}
                            <span className={`badge ${p.status}`}>
                              {p.status}
                            </span>
                          </h4>

                          <p>{p.description}</p>

                          <div className="petition-meta">

                            <span>📍 {p.location}</span>

                            <span>
                              Signatures: {p.total_signatures}/
                              {p.signature_threshold} ({perc}%)
                            </span>

                          </div>

                        </div>

                        {user.role === 'resident' &&
                          isOwner &&
                          p.status === 'open' && (

                            <button
                              className="ghost danger"
                              onClick={() =>
                                deletePetition(p.id, p.title)
                              }
                              style={{
                                padding: '4px 8px',
                                fontSize: '11px'
                              }}
                            >
                              Delete
                            </button>

                          )}

                      </div>

                      {/* MAP BUTTON */}
                      <button
                        className="ghost"
                        style={{
                          fontSize: '11px',
                          padding: '2px 8px',
                          width: 'fit-content',
                          marginTop: '6px'
                        }}
                        onClick={() =>
                          setOpenMapId(
                            openMapId === p.id ? null : p.id
                          )
                        }
                      >
                        {openMapId === p.id
                          ? 'Hide Map'
                          : '📍 View on Map'}
                      </button>

                      {openMapId === p.id && (
                        <PetitionMap location={p.location} />
                      )}

                      {/* SIGN PETITION */}
                      {user.role === 'resident' &&
                        Number(user.is_verified) === 1 &&
                        p.status === 'open' && (

                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'flex-end',
                              marginTop: '6px'
                            }}
                          >

                            <button
                              className="btn-details"
                              style={{
                                background: isSigned
                                  ? '#d32f2f'
                                  : 'var(--primary)'
                              }}
                              onClick={() =>
                                toggleSign(p.id, isSigned)
                              }
                            >
                              {isSigned ? 'Withdraw' : 'Sign'}
                            </button>

                          </div>

                        )}

                    </li>

                  )
                })}

            </ul>

          </div>

        )}

        {/* PROFILE */}
        {view === 'profile' && (

          <div
            className="card"
            style={{
              maxWidth: '600px',
              margin: '0 auto'
            }}
          >

            <h2>My Profile</h2>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '20px',
                marginBottom: '20px'
              }}
            >

              <div
                className="avatar"
                style={{
                  width: '64px',
                  height: '64px',
                  fontSize: '24px'
                }}
              >
                {getInitials(user.full_name)}
              </div>

              <div>
                <h3 style={{ margin: 0 }}>
                  {user.full_name}
                </h3>

                <p
                  className="muted"
                  style={{ margin: '4px 0 0 0' }}
                >
                  @{user.username}
                </p>
              </div>

            </div>

            <p>
              <strong>Role:</strong>{' '}
              {user.role === 'secretary'
                ? 'Barangay Secretary'
                : 'Resident'}
            </p>

            <p>
              <strong>Account Status:</strong>{' '}

              <span
                className={`badge ${
                  Number(user.is_verified) === 1
                    ? 'active'
                    : 'pending'
                }`}
              >
                {Number(user.is_verified) === 1
                  ? 'Verified'
                  : 'Pending Verification'}
              </span>
            </p>

          </div>

        )}

        {/* NOTIFICATIONS */}
        {view === 'notifications' && (

          <div className="card">

            <h2>Notifications & Updates</h2>

            {user.role === 'resident' &&
              Number(user.is_verified) === 1 && (

                <div
                  className="notif-item"
                  style={{ padding: '14px 0' }}
                >

                  <div className="notif-dot" />

                  <div>
                    <strong>
                      Account verified successfully.
                    </strong>

                    <div
                      className="muted"
                      style={{ fontSize: '12px' }}
                    >
                      Your resident account is fully active and
                      authorized to create and sign petitions.
                    </div>
                  </div>

                </div>

              )}

            {updates.map(u => (

              <div
                key={u.id}
                className="notif-item"
                style={{ padding: '14px 0' }}
              >

                <div className="notif-dot" />

                <div>

                  <strong>
                    Petition #{u.petition_id} status changed to:{' '}
                    {String(u.status || '').toUpperCase()}
                  </strong>

                  <div
                    className="muted"
                    style={{ fontSize: '12px' }}
                  >
                    {u.message}
                  </div>

                  <span
                    className="muted"
                    style={{ fontSize: '10px' }}
                  >
                    <DateBadge dateString={u.created_at} />
                  </span>

                </div>

              </div>

            ))}

            {updates.length === 0 &&
              !(user.role === 'resident' &&
                Number(user.is_verified) === 1) && (

                <p className="empty-state">
                  No notifications yet.
                </p>

              )}

          </div>

        )}

      </main>

    </div>
  )
}
