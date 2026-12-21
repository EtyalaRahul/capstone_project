import { useCallback, useEffect, useState } from 'react'
import { fetchAdminOrders } from '../../api/adminApi.js'
import Loader from '../../components/common/Loader.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import Input from '../../components/common/Input.jsx'
import Button from '../../components/common/Button.jsx'

const orderStatuses = [
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'PICKED_UP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'REJECTED',
]

function Orders() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [data, setData] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetchAdminOrders({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: status || undefined,
      })
      setData(response.data || [])
      setPagination(response.pagination || null)
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load admin orders')
    } finally {
      setLoading(false)
    }
  }, [page, search, status])

  useEffect(() => {
    load()
  }, [load])

  return (
    <section className="customer-page">
      <div className="section-head"><h1>Orders</h1><p>Global order visibility for operations.</p></div>
      <div className="filter-grid">
        <Input label="Search by order ID" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="input-group">
          <label htmlFor="admin-order-status" className="input-label">Order status</label>
          <select id="admin-order-status" className="input" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All statuses</option>
            {orderStatuses.map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}
          </select>
        </div>
        <div style={{ alignSelf: 'end' }}><Button onClick={load}>Apply</Button></div>
      </div>

      {loading && <Loader text="Loading orders..." />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && data.length === 0 && <EmptyState title="No orders" />}

      {!loading && !error && data.length > 0 && (
        <>
          <div className="list-stack">
            {data.map((order) => (
              <article key={order._id} className="list-card">
                <div>
                  <h3>Order #{order._id}</h3>
                  <p>Customer: {order.customer?.firstName} {order.customer?.lastName}</p>
                  <p>Restaurant: {order.restaurant?.name}</p>
                  <p>Status: {order.status}</p>
                  <p>Total: Rs {order.pricing?.grandTotal?.toFixed?.(2) || '0.00'}</p>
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

export default Orders
