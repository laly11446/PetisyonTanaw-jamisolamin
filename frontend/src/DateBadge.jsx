export default function DateBadge({ dateString }) {
  if (!dateString) return <span className="muted">—</span>
  const d = new Date(dateString)
  if (isNaN(d.getTime())) return <span className="muted">—</span>
  return <span title={d.toLocaleString()}>{d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
}