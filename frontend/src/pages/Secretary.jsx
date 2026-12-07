
import { useEffect, useState } from 'react'
import { api } from '../api.js'
import DateBadge from '../DateBadge.jsx'

const STATUS_OPTIONS = [
    'forwarded',
    'under_review',
    'approved',
    'rejected',
    'completed'
]

export default function Secretary() {
    // RESIDENT DATA
    const [pendingResidents, setPendingResidents] = useState([])
    const [verifiedResidents, setVerifiedResidents] = useState([])
    const [totalResidents, setTotalResidents] = useState(0)

    // OTHER DATA
    const [updates, setUpdates] = useState([])
    const [petitions, setPetitions] = useState([])

    const [selectedStatuses, setSelectedStatuses] = useState({})
    const [messages, setMessages] = useState({})

    const [loading, setLoading] = useState(true)
    const [processing, setProcessing] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    useEffect(() => {
        load()
    }, [])

    // LOAD DASHBOARD DATA
    async function load() {
        setLoading(true)
        setError('')

        try {
            const [u, s, p] = await Promise.all([
                api.get('users.php'),
                api.get('status_update.php'),
                api.get('petitions.php')
            ])

            // SEPARATE PENDING AND VERIFIED RESIDENTS
            setPendingResidents(u.pending_residents || [])
            setVerifiedResidents(u.residents || [])

            setTotalResidents(
                u.total_residents ?? (u.residents || []).length
            )

            setUpdates(s.updates || [])
            setPetitions(p.petitions || [])

            // INITIALIZE PETITION STATUS
            const statuses = {}

            ;(p.petitions || []).forEach(petition => {
                statuses[petition.id] =
                    petition.status === 'open'
                        ? 'forwarded'
                        : petition.status
            })

            setSelectedStatuses(statuses)

        } catch (e) {
            setError(e.message || 'Unable to load dashboard.')
        } finally {
            setLoading(false)
        }
    }

    // APPROVE RESIDENT
    async function approve(id) {
        setError('')
        setSuccess('')
        setProcessing(true)

        try {
            const result = await api.post('users.php', {
                resident_id: Number(id)
            })

            if (result.success === false) {
                throw new Error(result.message || 'Approval failed.')
            }

            setSuccess('Resident account approved successfully.')

            // RELOAD BOTH RESIDENT LISTS
            await load()

        } catch (e) {
            setError(e.message || 'Unable to approve resident.')
        } finally {
            setProcessing(false)
        }
    }

    // UPDATE SELECTED STATUS
    function handleStatusChange(id, value) {
        setSelectedStatuses(prev => ({
            ...prev,
            [id]: value
        }))
    }

    // UPDATE MESSAGE
    function handleMessageChange(id, value) {
        setMessages(prev => ({
            ...prev,
            [id]: value
        }))
    }

    // UPDATE PETITION STATUS
    async function updatePetitionStatus(petition) {
        const status = selectedStatuses[petition.id]
        const message = messages[petition.id] || ''

        if (!status || !STATUS_OPTIONS.includes(status)) {
            setError('Please select a valid petition status.')
            return
        }

        if (status === petition.status && !message.trim()) {
            setError('Please select a different status or enter an update message.')
            return
        }

        setError('')
        setSuccess('')
        setProcessing(true)

        try {
            const result = await api.post('status_update.php', {
                petition_id: Number(petition.id),
                status: status,
                message: message.trim() ||
                    `Petition status updated to ${status.replaceAll('_', ' ')}.`
            })

            if (result.success === false) {
                throw new Error(result.message || 'Unable to update petition.')
            }

            setSuccess(
                `Petition "${petition.title}" updated successfully.`
            )

            setMessages(prev => ({
                ...prev,
                [petition.id]: ''
            }))

            await load()

        } catch (e) {
            setError(e.message || 'Unable to update petition status.')
        } finally {
            setProcessing(false)
        }
    }

    // FORMAT STATUS
    function formatStatus(status) {
        return String(status || 'open')
            .replaceAll('_', ' ')
            .replace(/\b\w/g, letter => letter.toUpperCase())
    }

    // STATUS CLASS
    function getStatusClass(status) {
        const value = String(status || '').toLowerCase()

        if (value === 'approved' || value === 'completed') {
            return 'sec-status-active'
        }

        if (value === 'rejected') {
            return 'sec-status-rejected'
        }

        if (value === 'forwarded') {
            return 'sec-status-forwarded'
        }

        return 'sec-status-pending'
    }

    const approvedPetitions = petitions.filter(
        p => p.status === 'approved'
    ).length

    return (
        <div className="secretary-dashboard">

            {/* MESSAGES */}

            {error && (
                <div className="sec-error">
                    {error}
                </div>
            )}

            {success && (
                <div className="sec-success">
                    {success}
                </div>
            )}

            {/* WELCOME BANNER */}

            <section className="sec-welcome">
                <div>
                    <h1>Welcome back, Ma’am Secretary!</h1>

                    <p>
                        Here's what's happening in PetisyonTanaw today.
                    </p>

                    <span className="sec-welcome-line"></span>
                </div>
            </section>

            {/* STATISTICS */}

            <section className="sec-stats">

                <div className="sec-stat-card">
                    <div className="sec-stat-icon">▤</div>

                    <div>
                        <h2>{loading ? '—' : petitions.length}</h2>
                        <p>Total Petitions</p>
                    </div>
                </div>

                <div className="sec-stat-card">
                    <div className="sec-stat-icon">◷</div>

                    <div>
                        <h2>{loading ? '—' : pendingResidents.length}</h2>
                        <p>Pending Approval</p>
                    </div>
                </div>

                <div className="sec-stat-card">
                    <div className="sec-stat-icon">✓</div>

                    <div>
                        <h2>{loading ? '—' : approvedPetitions}</h2>
                        <p>Approved Petitions</p>
                    </div>
                </div>

                <div className="sec-stat-card">
                    <div className="sec-stat-icon">♟</div>

                    <div>
                        <h2>{loading ? '—' : totalResidents}</h2>
                        <p>Total Verified Residents</p>
                    </div>
                </div>

            </section>

            {/* MAIN CONTENT */}

            <section className="sec-content-grid">

                {/* MANAGE PETITIONS */}

                <div className="sec-panel">

                    <div className="sec-panel-header">
                        <h2>
                            <span className="sec-heading-icon">⚑</span>
                            Manage Petitions
                        </h2>

                        <span className="sec-count">
                            {petitions.length} Total
                        </span>
                    </div>

                    <div className="sec-panel-body">

                        {loading ? (
                            <p className="sec-empty">
                                Loading petitions...
                            </p>
                        ) : petitions.length === 0 ? (
                            <p className="sec-empty">
                                No petitions available.
                            </p>
                        ) : (
                            petitions.map(p => (

                                <div
                                    className="sec-petition-item"
                                    key={p.id}
                                >

                                    <div className="sec-petition-placeholder">
                                        ▤
                                    </div>

                                    <div className="sec-petition-info">

                                        <div className="sec-petition-title-row">
                                            <h3>{p.title}</h3>

                                            <span className={`sec-status ${getStatusClass(p.status)}`}>
                                                {formatStatus(p.status)}
                                            </span>
                                        </div>

                                        <p className="sec-petition-description">
                                            {p.description || 'No description provided.'}
                                        </p>

                                        <div className="sec-petition-meta">
                                            <span>
                                                📍 {p.location || 'Location not specified'}
                                            </span>

                                            <span>
                                                <DateBadge dateString={p.created_at} />
                                            </span>
                                        </div>

                                        {/* STATUS MANAGEMENT */}

                                        <div style={{ marginTop: '14px' }}>

                                            <label>
                                                <strong>Update Petition Status</strong>
                                            </label>

                                            <select
                                                value={selectedStatuses[p.id] || 'forwarded'}
                                                onChange={e =>
                                                    handleStatusChange(
                                                        p.id,
                                                        e.target.value
                                                    )
                                                }
                                                disabled={processing}
                                                style={{
                                                    width: '100%',
                                                    marginTop: '7px'
                                                }}
                                            >
                                                {STATUS_OPTIONS.map(status => (
                                                    <option
                                                        key={status}
                                                        value={status}
                                                    >
                                                        {formatStatus(status)}
                                                    </option>
                                                ))}
                                            </select>

                                            <textarea
                                                placeholder="Enter update message for residents..."
                                                value={messages[p.id] || ''}
                                                onChange={e =>
                                                    handleMessageChange(
                                                        p.id,
                                                        e.target.value
                                                    )
                                                }
                                                disabled={processing}
                                                rows={2}
                                                style={{
                                                    width: '100%',
                                                    marginTop: '8px',
                                                    resize: 'vertical'
                                                }}
                                            />

                                            <button
                                                className="sec-approve-btn"
                                                disabled={processing}
                                                onClick={() =>
                                                    updatePetitionStatus(p)
                                                }
                                                style={{
                                                    width: '100%',
                                                    marginTop: '8px'
                                                }}
                                            >
                                                {processing
                                                    ? 'Processing...'
                                                    : 'Save Status Update'}
                                            </button>

                                        </div>

                                    </div>

                                </div>

                            ))
                        )}

                    </div>
                </div>

                {/* RIGHT COLUMN */}

                <div className="sec-right-column">

                    {/* PENDING APPROVALS */}

                    <div className="sec-panel">

                        <div className="sec-panel-header">
                            <h2>
                                <span className="sec-heading-icon">✓</span>
                                Pending Approvals ({pendingResidents.length})
                            </h2>
                        </div>

                        <div className="sec-panel-body">

                            {loading ? (
                                <p className="sec-empty">
                                    Loading residents...
                                </p>
                            ) : pendingResidents.length === 0 ? (
                                <p className="sec-empty">
                                    No pending resident accounts.
                                </p>
                            ) : (
                                pendingResidents.map(r => (

                                    <div
                                        className="sec-resident-item"
                                        key={r.id}
                                    >

                                        <div className="sec-resident-avatar">
                                            {(r.full_name || r.username || 'R')
                                                .charAt(0)
                                                .toUpperCase()}
                                        </div>

                                        <div className="sec-resident-info">
                                            <h3>
                                                {r.full_name || 'Unnamed Resident'}
                                            </h3>

                                            <p>
                                                {r.username || 'Resident Account'}
                                            </p>
                                        </div>

                                        <button
                                            className="sec-approve-btn"
                                            disabled={processing}
                                            onClick={() => approve(r.id)}
                                        >
                                            {processing ? 'Processing...' : 'Approve'}
                                        </button>

                                    </div>

                                ))
                            )}

                        </div>
                    </div>

                    {/* VERIFIED RESIDENTS SUMMARY */}

                    <div className="sec-panel">

                        <div className="sec-panel-header">
                            <h2>
                                <span className="sec-heading-icon">♟</span>
                                Verified Residents ({verifiedResidents.length})
                            </h2>
                        </div>

                        <div className="sec-panel-body">

                            {loading ? (
                                <p className="sec-empty">
                                    Loading verified residents...
                                </p>
                            ) : verifiedResidents.length === 0 ? (
                                <p className="sec-empty">
                                    No verified residents yet.
                                </p>
                            ) : (
                                verifiedResidents.map(r => (

                                    <div
                                        className="sec-resident-item"
                                        key={r.id}
                                    >

                                        <div className="sec-resident-avatar">
                                            {(r.full_name || r.username || 'R')
                                                .charAt(0)
                                                .toUpperCase()}
                                        </div>

                                        <div className="sec-resident-info">
                                            <h3>
                                                {r.full_name || 'Unnamed Resident'}
                                            </h3>

                                            <p>
                                                {r.username || 'Resident Account'}
                                            </p>

                                            <span className="sec-status sec-status-active">
                                                Verified
                                            </span>
                                        </div>

                                    </div>

                                ))
                            )}

                        </div>
                    </div>

                    {/* RECENT UPDATES */}

                    <div className="sec-panel sec-updates-panel">

                        <div className="sec-panel-header">
                            <h2>
                                <span className="sec-heading-icon">♟</span>
                                Recent Updates
                            </h2>

                            <span className="sec-count">
                                {updates.length} Updates
                            </span>
                        </div>

                        <div className="sec-panel-body">

                            {loading ? (
                                <p className="sec-empty">
                                    Loading updates...
                                </p>
                            ) : updates.length === 0 ? (
                                <p className="sec-empty">
                                    No recent updates available.
                                </p>
                            ) : (
                                updates.slice(0, 10).map((u, index) => (

                                    <div
                                        className="sec-update-item"
                                        key={u.id || index}
                                    >

                                        <div className="sec-update-icon">
                                            ✓
                                        </div>

                                        <div className="sec-update-info">

                                            <h3>
                                                Petition #{u.petition_id} updated:
                                                {' '}{formatStatus(u.status)}
                                            </h3>

                                            <p>
                                                {u.message}
                                            </p>

                                            <span>
                                                <DateBadge dateString={u.created_at} />
                                            </span>

                                        </div>

                                    </div>

                                ))
                            )}

                        </div>
                    </div>

                </div>

            </section>

            {/* FOOTER */}

            <section className="sec-footer-banner">

                <div className="sec-footer-icon">🤝</div>

                <div>
                    <h2>PetisyonTanaw</h2>

                    <p>
                        A more responsive and participative barangay for everyone.
                    </p>
                </div>

                <div className="sec-footer-decoration">
                    Together for a Better Barangay
                </div>

            </section>

        </div>
    )
}
