import { useEffect, useState } from 'react'
import { api } from '../api.js'

export default function Secretary() {
  const [residents, setResidents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [petitionId, setPetitionId] = useState('')
  const [status, setStatus] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    loadResidents()
  }, [])

  async function loadResidents() {
    setLoading(true)
    setError('')
    try {
      const d = await api.get('users.php')
      setResidents(d.pending_residents || [])
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function approveResident(id) {
    try {
      await api.post('users.php', { resident_id: id })
      setResidents(residents.filter(r => r.id !== id))
    } catch (e) {
      setError(e.message)
    }
  }

  async function postStatusUpdate(e) {
    e.preventDefault()
    setError('')
    const allowed = ['forwarded', 'under_review', 'approved', 'rejected', 'completed']
    if (!petitionId || !status || !message || !allowed.includes(status)) {
      setError('Petition ID, status, and message are required.')
      return
    }
    try {
      await api.post('status_update.php', {
        petition_id: parseInt(petitionId, 10),
        status,
        message,
      })
      setPetitionId('')
      setStatus('')
      setMessage('')
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <>
      {error && <p className="error">⚠ {error}</p>}

      <h2>Pending Residents</h2>
      {loading ? (
        <p className="muted">Loading...</p>
      ) : residents.length === 0 ? (
        <p className="muted">No pending residents.</p>
      ) : (
        <ul className="list">
          {residents.map(r => (
            <li key={r.id}>
              <span>{r.full_name} ({r.username})</span>
              <button className="ghost" onClick={() => approveResident(r.id)}>Approve</button>
            </li>
          ))}
        </ul>
      )}

      <h2>Post Status Update</h2>
      <form onSubmit={postStatusUpdate} className="row">
        <input
          type="number"
          min="1"
          value={petitionId}
          onChange={(e) => setPetitionId(e.target.value)}
          placeholder="Petition ID"
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Select status</option>
          <option value="under_review">Under Review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="completed">Completed</option>
        </select>
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Message to residents"
        />
        <button type="submit">Post Update</button>
      </form>
    </>
  )
}