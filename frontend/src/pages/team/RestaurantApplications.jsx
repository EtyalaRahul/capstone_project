import { useCallback, useEffect, useState } from 'react'
import {
  fetchTeamRestaurantApplications,
  reviewTeamRestaurant,
} from '../../api/refundApi.js'
import Button from '../../components/common/Button.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import Loader from '../../components/common/Loader.jsx'
import Pagination from '../../components/common/Pagination.jsx'

function RestaurantApplications() {
  const [restaurants, setRestaurants] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('PENDING')
  const [reasons, setReasons] = useState({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetchTeamRestaurantApplications({ page, limit: 20, approvalStatus: status })
      setRestaurants(response.data || [])
      setPagination(response.pagination || null)
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Failed to load restaurant applications')
    } finally {
      setLoading(false)
    }
  }, [page, status])

  useEffect(() => {
    load()
  }, [load])

  const review = async (restaurantId, action) => {
    const reason = reasons[restaurantId]?.trim() || ''
    if (action === 'reject' && !reason) {
      setError('Enter a rejection reason before rejecting an application.')
      return
    }
    setBusy(restaurantId)
    setError('')
    try {
      await reviewTeamRestaurant(restaurantId, action, reason)
      await load()
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Failed to update application')
    } finally {
      setBusy('')
    }
  }

  return (
    <section className="customer-page container">
      <div className="section-head">
        <span className="section-eyebrow">Foodie Hub operations</span>
        <h1>Restaurant applications</h1>
        <p>Review restaurant details and record approval decisions with an auditable history.</p>
      </div>
      {error && <ErrorState message={error} onRetry={load} />}
      <div className="input-group">
        <label className="input-label" htmlFor="application-status">Application status</label>
        <select id="application-status" className="input" value={status} onChange={(event) => {
          setStatus(event.target.value)
          setPage(1)
        }}>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>
      {loading && <Loader text="Loading applications..." />}
      {!loading && restaurants.length === 0 && <EmptyState title="No applications" description="No restaurants match this status." />}
      {!loading && restaurants.length > 0 && (
        <>
          <div className="list-stack">
            {restaurants.map((restaurant) => (
              <article className="list-card" key={restaurant._id}>
                <div>
                  {restaurant.image && <img src={restaurant.image} alt="" width="180" />}
                  <h2>{restaurant.name}</h2>
                  <p>{restaurant.description}</p>
                  <p>Owner: {restaurant.owner?.firstName} {restaurant.owner?.lastName} · {restaurant.owner?.email} · {restaurant.owner?.phone}</p>
                  <p>{restaurant.address?.street}, {restaurant.address?.city}, {restaurant.address?.state} {restaurant.address?.postalCode}</p>
                  <p>Cuisines: {(restaurant.cuisineTypes || []).join(', ')}</p>
                  <p>Status: {restaurant.approvalStatus}{restaurant.rejectionReason ? ` — ${restaurant.rejectionReason}` : ''}</p>
                  {restaurant.approvalHistory?.map((entry, index) => (
                    <p key={`${entry.changedAt}-${index}`}>{entry.status} · {new Date(entry.changedAt).toLocaleString()}{entry.reason ? ` · ${entry.reason}` : ''}</p>
                  ))}
                </div>
                {!['APPROVED', 'REJECTED'].includes(restaurant.approvalStatus) && (
                  <div className="filter-grid">
                    <div className="input-group">
                      <label className="input-label" htmlFor={`reason-${restaurant._id}`}>Rejection reason (required to reject)</label>
                      <textarea id={`reason-${restaurant._id}`} className="input" value={reasons[restaurant._id] || ''} onChange={(event) => setReasons((current) => ({ ...current, [restaurant._id]: event.target.value }))} />
                    </div>
                    <div>
                      <Button size="sm" onClick={() => review(restaurant._id, 'approve')} loading={busy === restaurant._id}>Approve</Button>
                      <Button size="sm" variant="secondary" onClick={() => review(restaurant._id, 'reject')} loading={busy === restaurant._id}>Reject</Button>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
          <Pagination pagination={pagination} onChange={setPage} />
        </>
      )}
    </section>
  )
}

export default RestaurantApplications
