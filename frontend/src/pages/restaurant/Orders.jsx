import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  acceptOwnerOrder,
  fetchMyRestaurant,
  fetchOwnerOrders,
  prepareOwnerOrder,
  readyOwnerOrder,
  rejectOwnerOrder,
} from '../../api/restaurantOwnerApi.js'
import Loader from '../../components/common/Loader.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import Button from '../../components/common/Button.jsx'
import Pagination from '../../components/common/Pagination.jsx'

function Orders() {
  const [restaurant, setRestaurant] = useState(null)
  const [orders, setOrders] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) {
      setLoading(true)
      setError('')
    }
    try {
      const restaurantResponse = await fetchMyRestaurant()
      const ownRestaurant = restaurantResponse.data || null
      setRestaurant(ownRestaurant)
      setError('')

      if (!ownRestaurant) {
        setOrders([])
        setPagination(null)
        return
      }

      if (ownRestaurant.approvalStatus !== 'APPROVED' || !ownRestaurant.isActive) {
        setOrders([])
        setPagination(null)
        return
      }

      const response = await fetchOwnerOrders({ page, limit: 10 })
      setOrders(response.data || [])
      setPagination(response.pagination || null)
      setError('')
    } catch (err) {
      if (err?.response?.status === 403) {
        setError(err?.response?.data?.message || 'Restaurant approval pending')
      } else {
        setError(err?.response?.data?.message || 'Failed to load owner orders')
      }
    } finally {
      if (!quiet) setLoading(false)
    }
  }, [page])

  useEffect(() => {
    load()
    const refresh = () => {
      if (document.visibilityState === 'visible') load({ quiet: true })
    }
    const interval = window.setInterval(refresh, 20000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [load])

  if (!loading && !error && !restaurant) {
    return (
      <section className="customer-page">
        <div className="section-head">
          <h1>Restaurant Orders</h1>
          <p>Create your restaurant profile to start receiving orders.</p>
        </div>
        <div style={{ marginTop: '1rem' }}>
          <Link className="btn btn--primary btn--md" to="/restaurant/profile">Create Profile</Link>
        </div>
      </section>
    )
  }

  if (!loading && !error && restaurant && (restaurant.approvalStatus !== 'APPROVED' || !restaurant.isActive)) {
    const isPending = restaurant.approvalStatus === 'PENDING'
    const isRejected = restaurant.approvalStatus === 'REJECTED'
    const title = isPending
      ? 'Waiting For Admin Approval'
      : isRejected
        ? 'Approval Rejected'
        : 'Restaurant Inactive'
    const description = isPending
      ? 'Order management will be enabled after admin approves your restaurant profile.'
      : isRejected
        ? 'Update your profile details and resubmit for approval.'
        : 'Your restaurant is inactive. Contact admin for reactivation.'

    return (
      <section className="customer-page">
        <div className="section-head">
          <h1>Restaurant Orders</h1>
          <p>Onboarding status.</p>
        </div>
        <article className="list-card" style={{ borderLeft: '4px solid var(--color-warning)' }}>
          <h3>{title}</h3>
          <p>{description}</p>
          <p>Current status: {restaurant.approvalStatus}</p>
          <div style={{ marginTop: '0.75rem' }}>
            <Link className="btn btn--secondary btn--sm" to="/restaurant/profile">Open Profile</Link>
          </div>
        </article>
      </section>
    )
  }

  const act = async (fn, orderId) => {
    try {
      await fn(orderId)
      await load()
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update order')
    }
  }

  const renderActions = (order) => {
    if (order.status === 'PLACED') {
      return (
        <>
          <Button size="sm" onClick={() => act(acceptOwnerOrder, order._id)}>Accept</Button>
          <Button size="sm" variant="secondary" onClick={() => act(rejectOwnerOrder, order._id)}>Reject</Button>
        </>
      )
    }
    if (order.status === 'ACCEPTED') {
      return <Button size="sm" onClick={() => act(prepareOwnerOrder, order._id)}>Mark Preparing</Button>
    }
    if (order.status === 'PREPARING') {
      return <Button size="sm" onClick={() => act(readyOwnerOrder, order._id)}>Mark Ready</Button>
    }
    return null
  }

  return (
    <section className="customer-page">
      <div className="section-head">
        <h1>Restaurant Orders</h1>
        <p>Manage incoming and active orders.</p>
      </div>

      {loading && <Loader text="Loading orders..." />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && orders.length === 0 && (
        <EmptyState title="No orders" description="Orders will appear here when customers place them." />
      )}

      {!loading && orders.length > 0 && (
        <>
          <div className="list-stack">
            {orders.map((order) => (
              <article key={order._id} className="list-card">
                <div>
                  <h3>Order #{order._id.slice(-8).toUpperCase()}</h3>
                  <p>Customer: {order.customer?.firstName} {order.customer?.lastName}</p>
                  <p>Items: {order.items.length}</p>
                  <p>Total: Rs {order.pricing?.grandTotal?.toFixed?.(2) || '0.00'}</p>
                  <p>Status: {order.status}</p>
                  <p>
                    Pincode: {order.deliveryAddress?.postalCode} | Payment: {order.payment?.method}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>{renderActions(order)}</div>
              </article>
            ))}
          </div>
          <Pagination pagination={pagination} onChange={setPage} />
        </>
      )}
    </section>
  )
}

export default Orders
