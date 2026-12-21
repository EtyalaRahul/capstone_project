import { useCallback, useEffect, useState } from 'react'
import { fetchAdminAuditLogs } from '../../api/adminApi.js'
import EmptyState from '../../components/common/EmptyState.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import Loader from '../../components/common/Loader.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import Input from '../../components/common/Input.jsx'
import Button from '../../components/common/Button.jsx'

function AuditLogs() {
  const [action, setAction] = useState('')
  const [entityType, setEntityType] = useState('')
  const [entityId, setEntityId] = useState('')
  const [filters, setFilters] = useState({})
  const [page, setPage] = useState(1)
  const [logs, setLogs] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetchAdminAuditLogs({
        page,
        limit: 25,
        ...filters,
      })
      setLogs(response.data || [])
      setPagination(response.pagination || null)
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Could not load the audit trail.')
    } finally {
      setLoading(false)
    }
  }, [page, filters])

  useEffect(() => {
    load()
  }, [load])

  const applyFilters = (event) => {
    event.preventDefault()
    setPage(1)
    setFilters({
      action: action.trim() || undefined,
      entityType: entityType || undefined,
      entityId: entityId.trim() || undefined,
    })
  }

  return (
    <section className="customer-page container">
      <div className="section-head">
        <h1>Audit trail</h1>
        <p>Review timestamped administrative and operations decisions.</p>
      </div>
      <form className="filter-grid" onSubmit={applyFilters}>
        <Input label="Action" value={action} onChange={(event) => setAction(event.target.value)} placeholder="e.g. DELIVERY_APPLICATION_APPROVED" />
        <Input label="Entity ID" value={entityId} onChange={(event) => setEntityId(event.target.value)} />
        <div className="input-group">
          <label htmlFor="audit-entity-type" className="input-label">Entity type</label>
          <select id="audit-entity-type" className="input" value={entityType} onChange={(event) => setEntityType(event.target.value)}>
            <option value="">All</option>
            <option value="USER">User</option>
            <option value="RESTAURANT">Restaurant</option>
            <option value="DELIVERY_PARTNER">Delivery partner</option>
            <option value="REFUND_CLAIM">Refund claim</option>
          </select>
        </div>
        <div style={{ alignSelf: 'end' }}><Button type="submit">Apply filters</Button></div>
      </form>

      {error && <ErrorState message={error} onRetry={load} />}
      {loading && <Loader text="Loading audit events..." />}
      {!loading && !error && !logs.length && <EmptyState title="No audit events" />}
      {!loading && !error && logs.length > 0 && (
        <>
          <div className="list-stack">
            {logs.map((entry) => (
              <article className="list-card" key={entry._id}>
                <div>
                  <h2>{entry.action.replaceAll('_', ' ')}</h2>
                  <p>{entry.entityType} · {entry.entityId}</p>
                  <p>By {entry.actor?.firstName} {entry.actor?.lastName} ({entry.actor?.role}) · {new Date(entry.createdAt).toLocaleString()}</p>
                  {entry.details && <pre>{JSON.stringify(entry.details, null, 2)}</pre>}
                </div>
              </article>
            ))}
          </div>
          <Pagination pagination={pagination} onChange={setPage} />
        </>
      )}
    </section>
  )
}

export default AuditLogs
