import { useState, useEffect } from 'react'
import { api } from './api.js'
import { RequireRole } from './components/RequireRole.jsx'
import { Notice } from './components/Notice.jsx'

export default function Petitions() {
  const [petitions, setPetitions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('petitions.php')
      .then(setPetitions)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const load = () => {
    setLoading(true)
    setError('')
    api.get('petitions.php')
      .then(setPetitions)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  const addPetition = (petition) => {
    load()
  }

  const editPetition = (petition) => {
    // Would open edit form in real app
    alert(`Edit: ${petition.title}`)
  }

  const removePetition = (id, title) => {
    if (confirm(`Delete ${title}?`)) {
      api.del(`petitions.php?id=${id}`)
        .then(load)
        .catch(setError)
    }
  }

  if (loading) return <div>Loading...</div>
  if (error) return <Notice kind="error">{error}</Notice>

  return (
    <div className="wrap">
      <h1>Petitions</h1>
      
      {petitions.length === 0 ? (
        <p>No petitions yet. Create one to get started!</p>
      ) : (
        <ul className="list">
          {petitions.map((petition) => (
            <li key={petition.id} className="list-item">
              <div className="row">
                <span>{petition.title}</span>
                <span className="actions">
                  <button className="ghost" onClick={() => editPetition(petition)}>
                    Edit
                  </button>
                  <button className="ghost danger" 
                    onClick={() => removePetition(petition.id, petition.title)}>
                    Delete
                  </button>
                </span>
              </div>
              <div className="row" style={{ margin: '8px 0' }}>
                <span>Status: {petition.status}</span>
                <span>Signatures: {petition.total_signatures}/{petition.signature_threshold}</span>
              </div>
            </li>
          ))}
          {petitions.length === 0 && (
            <li className="muted">No petitions yet. Create one to get started!</li>
          )}
        </ul>
      )}
      
      <button 
        className="row" 
        onClick={() => window.location.href = '/petitions/new'}
      >
        <span>+ Add New Petition</span>
      </button>
    </div>
  )
}