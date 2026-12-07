import { useState } from 'react'
import { api } from './api.js'
import { RequireRole } from './components/RequireRole.jsx'

export default function PetitionNew() {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [threshold, setThreshold] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!title || !description || !location || !threshold || threshold < 1) {
      setError('All fields are required and threshold must be at least 1')
      return
    }

    try {
      await api.post('petitions.php', {
        title,
        description,
        location,
        signature_threshold: parseInt(threshold)
      })
      window.location.href = '/'
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="wrap">
      <h1>Create New Petition</h1>
      <form onSubmit={handleSubmit} className="row">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Petition title"
          required
        />
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description"
          required
        />
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Location (e.g., Barangay Main Road)"
          required
        />
        <input
          type="number"
          value={threshold}
          onChange={(e) => setThreshold(e.target.value)}
          placeholder="Signature threshold"
          min="1"
          required
        />
        <button type="submit">Create Petition</button>
      </form>
      {error && <p className="error">⚠ {error}</p>}
    </div>
  )
}