import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'
import {
  acceptDeliveryOrder,
  fetchAssignedDeliveryOrders,
  fetchAvailableDeliveryOrders,
  markDeliveredOrder,
  outForDeliveryOrder,
  pickupDeliveryOrder,
  rejectDeliveryOrder,
} from '../../api/deliveryApi.js'
import Loader from '../../components/common/Loader.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import Button from '../../components/common/Button.jsx'

function Orders() {
  const { user } = useAuth()
  const [tab, setTab] = useState('available')
  const [orders, setOrders] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const serviceablePincodes = user?.deliveryProfile?.serviceablePincodes || []

  const load = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) {
      setLoading(true)
      setError('')
    }
    try {
      const response =
        tab === 'available'
          ? await fetchAvailableDeliveryOrders({ page, limit: 10 })
          : await fetchAssignedDeliveryOrders({ page, limit: 10 })
      setOrders(response.data || [])
      setPagination(response.pagination || null)
      setError('')
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load delivery orders')
    } finally {
      if (!quiet) setLoading(false)
    }
  }, [page, tab])

  useEffect(() => {
    load()
    const refresh = () => {
      if (document.visibilityState === 'visible') load({ quiet: true })
    }
    const interval = window.setInterval(refresh, 15000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [load])

  const act = async (fn, orderId) => {
    try {
      await fn(orderId)
      if (fn === acceptDeliveryOrder && tab !== 'assigned') {
        setTab('assigned')
        setPage(1)
        return
      }
      await load()
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update delivery order')
    }
  }

  const renderAction = (order) => {
    if (tab === 'available') {
      const canReject = order.deliveryAssignmentStatus === 'PENDING'
      return (
        <>
          <Button size="sm" onClick={() => act(acceptDeliveryOrder, order._id)}>Accept</Button>
          {canReject && (
            <Button size="sm" variant="secondary" onClick={() => act(rejectDeliveryOrder, order._id)}>Reject</Button>
          )}
        </>
      )
    }
    if (order.deliveryAssignmentStatus === 'ASSIGNED') {
      return (
        <>
          <Button size="sm" onClick={() => act(acceptDeliveryOrder, order._id)}>Accept</Button>
          <Button size="sm" variant="secondary" onClick={() => act(rejectDeliveryOrder, order._id)}>Reject</Button>
        </>
      )
    }
    if (order.status === 'READY_FOR_PICKUP') {
      return <Button size="sm" onClick={() => act(pickupDeliveryOrder, order._id)}>Picked Up</Button>
    }
    if (order.status === 'PICKED_UP') {
      return <Button size="sm" onClick={() => act(outForDeliveryOrder, order._id)}>Out For Delivery</Button>
    }
    if (order.status === 'OUT_FOR_DELIVERY') {
      return <Button size="sm" onClick={() => act(markDeliveredOrder, order._id)}>Delivered</Button>
    }
    return null
  }

  return (
    <section className="customer-page">
      <div className="section-head">
        <h1>Delivery Orders</h1>
        <p>
          Available orders match your serviceable PIN codes:{' '}
          {serviceablePincodes.length
            ? serviceablePincodes.join(', ')
            : 'none configured — contact an administrator.'}
          {' '}Matching ready orders stay available until a partner accepts them.
        </p>
      </div>

      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <Button variant={tab === 'available' ? 'primary' : 'secondary'} onClick={() => { setTab('available'); setPage(1) }}>
          Available
        </Button>
        <Button variant={tab === 'assigned' ? 'primary' : 'secondary'} onClick={() => { setTab('assigned'); setPage(1) }}>
          Assigned
        </Button>
      </div>

      {loading && <Loader text="Loading delivery orders..." />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && orders.length === 0 && (
        <EmptyState title="No orders" description="No delivery orders found for this view." />
      )}

      {!loading && orders.length > 0 && (
        <>
          <div className="list-stack">
            {orders.map((order) => (
              <article key={order._id} className="list-card">
                <div>
                  <h3>Order #{order._id.slice(-8).toUpperCase()}</h3>
                  <p>Restaurant: {order.restaurant?.name}</p>
                  <p>Restaurant Pincode: {order.restaurant?.address?.postalCode}</p>
                  <p>Customer Pincode: {order.deliveryAddress?.postalCode}</p>
                  <p>Items: {order.items?.length || 0}</p>
                  <p>Total: Rs {order.pricing?.grandTotal?.toFixed?.(2) || '0.00'}</p>
                  <p>Status: {order.status}</p>
                </div>
                <div>{renderAction(order)}</div>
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
