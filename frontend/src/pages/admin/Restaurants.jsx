import { useCallback, useEffect, useState } from 'react'
import {
  approveRestaurant,
  fetchAdminRestaurants,
  rejectRestaurant,
  setAdminRestaurantActive,
} from '../../api/adminApi.js'
import Loader from '../../components/common/Loader.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import Button from '../../components/common/Button.jsx'
import Input from '../../components/common/Input.jsx'

function Restaurants() {
  const [search, setSearch] = useState('')
  const [approvalStatus, setApprovalStatus] = useState('')
  const [data, setData] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [rejectionReasons, setRejectionReasons] = useState({})

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetchAdminRestaurants({ page, limit: 10, search, approvalStatus })
      setData(response.data || [])
      setPagination(response.pagination || null)
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load restaurants')
    } finally {
      setLoading(false)
    }
  }, [page, search, approvalStatus])

  useEffect(() => {
    load()
  }, [load])

  const act = async (fn, id, arg) => {
    if (fn === rejectRestaurant && !arg?.trim()) {
      setError('Enter a review reason before rejecting a restaurant application.')
      return
    }
    try {
      if (arg === undefined) await fn(id)
      else await fn(id, arg)
      await load()
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update restaurant status')
    }
  }

  return (
    <section className="customer-page">
      <div className="section-head"><h1>Restaurants</h1><p>Approve, reject, and review restaurants.</p></div>
      <div className="filter-grid">
        <Input label="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="input-group">
          <label htmlFor="approval-filter" className="input-label">Approval Status</label>
          <select id="approval-filter" className="input" value={approvalStatus} onChange={(e) => setApprovalStatus(e.target.value)}>
            <option value="">All</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
        <div style={{ alignSelf: 'end' }}><Button onClick={() => { setPage(1); load() }}>Apply</Button></div>
      </div>

      {loading && <Loader text="Loading restaurants..." />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && data.length === 0 && <EmptyState title="No restaurants" />}

      {!loading && !error && data.length > 0 && (
        <>
          <div className="list-stack">
            {data.map((item) => (
              <article key={item._id} className="list-card">
                <div>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  <p>Owner: {item.owner?.firstName} {item.owner?.lastName}</p>
                  <p>Approval: {item.approvalStatus}</p>
                  <p>Active: {item.isActive ? 'Yes' : 'No'}</p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {item.approvalStatus === 'PENDING' && (
                    <>
                      <Button size="sm" onClick={() => act(approveRestaurant, item._id)}>Approve</Button>
                      <Input
                        label="Rejection reason"
                        value={rejectionReasons[item._id] || ''}
                        onChange={(event) => setRejectionReasons((current) => ({ ...current, [item._id]: event.target.value }))}
                      />
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => act(rejectRestaurant, item._id, rejectionReasons[item._id])}
                      >Reject</Button>
                    </>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => act(setAdminRestaurantActive, item._id, !item.isActive)}
                  >{item.isActive ? 'Deactivate' : 'Reactivate'}</Button>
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

export default Restaurants
