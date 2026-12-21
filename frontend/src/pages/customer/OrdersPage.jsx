import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchMyOrders } from '../../api/orderApi.js'
import EmptyState from '../../components/common/EmptyState.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import Skeleton from '../../components/common/Skeleton.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import { formatDateTime, formatMoney } from '../../utils/format.js'

function OrdersPage() {
  const [orders, setOrders] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadOrders = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) {
      setLoading(true)
      setError('')
    }
    try {
      const response = await fetchMyOrders({ page, limit: 10 })
      setOrders(response.data || [])
      setPagination(response.pagination || null)
      setError('')
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to fetch orders')
    } finally {
      if (!quiet) setLoading(false)
    }
  }, [page])

  useEffect(() => {
    loadOrders()
    const refresh = () => {
      if (document.visibilityState === 'visible') loadOrders({ quiet: true })
    }
    const interval = window.setInterval(refresh, 20000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [loadOrders])

  return (
    <section className="customer-page container">
      <div className="commerce-header">
        <span className="section-eyebrow">Your history</span>
        <h1>Orders, all in one place.</h1>
        <p>Follow active deliveries and revisit past meals.</p>
      </div>

      {loading && <Skeleton variant="list" count={5} />}
      {!loading && error && <ErrorState message={error} onRetry={() => loadOrders()} />}
      {!loading && !error && !orders.length && (
        <EmptyState title="No orders yet" description="Place your first order to get started." />
      )}

      {!loading && orders.length > 0 && (
        <>
          <div className="list-stack">
            {orders.map((order) => (
              <article key={order._id} className="order-history-card">
                <div>
                  <span className="order-history-card__id">#{order._id.slice(-8).toUpperCase()}</span>
                  <h3>{order.restaurant?.name}</h3>
                  <p>{formatDateTime(order.createdAt)}</p>
                </div>
                <div className="order-history-card__aside">
                  <StatusBadge status={order.status} />
                  <strong>{formatMoney(order.pricing?.grandTotal)}</strong>
                  <Link to={`/orders/${order._id}`} className="link-button">
                    View order →
                  </Link>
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

export default OrdersPage
