import { useEffect, useState } from 'react'
import { api } from './api.js'

export default function PetitionDetail() {
  const [petition, setPetition] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [iSigned, setISigned] = useState(false)
  const [signing, setSigning] = useState(false)

  // Get petition ID from URL (simple approach — works without react-router-dom)
  const urlParams = new URLSearchParams(window.location.search)
  const petitionId = urlParams.get('id')

  useEffect(() => {
    if (!petitionId) {
      setError('No petition ID provided.')
      setLoading(false)
      return
    }
    api.get(`signature.php?petition_id=${petitionId}`)
      .then(d => {
        setISigned(d.i_signed)
        // Fetch full petition details
        return api.get(`petitions.php`)
      })
      .then(d => {
        const p = (d.petitions || []).find(x => x.id == petitionId)
        if (p) setPetition(p)
        else setError('Petition not found.')
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [petitionId])

  async function toggleSign() {
    setSigning(true)
    try {
      if (iSigned) {
        await api.del(`signature.php?petition_id=${petitionId}`)
        setISigned(false)
      } else {
        await api.post('signature.php', { petition_id: parseInt(petitionId) })
        setISigned(true)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setSigning(false)
    }
  }

  if (loading) return <div className="wrap">Loading...</div>
  if (error) return <div className="wrap"><p className="error">{error}</p></div>
  if (!petition) return <div className="wrap">Petition not found.</div>

  return (
    <main className="wrap">
      <h1>{petition.title}</h1>
      <p className="muted">{petition.description}</p>
      <p><strong>Location:</strong> {petition.location}</p>
      <p><strong>Threshold:</strong> {petition.signature_threshold}</p>
      <p><strong>Signatures:</strong> {petition.total_signatures}/{petition.signature_threshold}</p>
      <p><strong>Status:</strong> {petition.status}</p>

      {petition.status === 'open' ? (
        <div>
          <button
            onClick={toggleSign}
            disabled={signing}
            className={iSigned ? 'ghost danger' : 'ghost'}
          >
            {signing ? 'Processing...' : (iSigned ? 'Remove Signature' : 'Sign Petition')}
          </button>
          {iSigned && <p className="muted">You have signed this petition.</p>}
        </div>
      ) : (
        <p className="error">This petition is no longer open for signing.</p>
      )}

      <p><a href="/">Back to list</a></p>
    </main>
  )
}