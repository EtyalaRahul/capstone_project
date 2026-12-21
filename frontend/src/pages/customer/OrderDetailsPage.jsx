import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { cancelOrder, fetchOrderById } from '../../api/orderApi.js'
import Button from '../../components/common/Button.jsx'
import Loader from '../../components/common/Loader.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import OrderTimeline from '../../components/order/OrderTimeline.jsx'
import { formatMoney } from '../../utils/format.js'

function OrderDetailsPage() {
  const { orderId } = useParams()
  const location = useLocation()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCancelDialog, setShowCancelDialog] = useState(false)

  const loadOrder = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) {
      setLoading(true)
      setError('')
    }
    try {
      const response = await fetchOrderById(orderId)
      setOrder(response.data)
      setError('')
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to fetch order details')
    } finally {
      if (!quiet) setLoading(false)
    }
  }, [orderId])

  useEffect(() => {
    loadOrder()
  }, [loadOrder])

  useEffect(() => {
    if (!order || ['DELIVERED', 'CANCELLED', 'REJECTED'].includes(order.status)) return undefined
    const refresh = () => {
      if (document.visibilityState === 'visible') loadOrder({ quiet: true })
    }
    const interval = window.setInterval(refresh, 15000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [loadOrder, order])

  const canCancel = useMemo(() => {
    return ['PLACED', 'ACCEPTED'].includes(order?.status)
  }, [order])

  const visibleTimeline = useMemo(() => {
    if (!order?.statusHistory) return []
    return [...order.statusHistory].sort(
      (left, right) => new Date(left.changedAt) - new Date(right.changedAt),
    )
  }, [order])

  const onCancel = async () => {
    try {
      await cancelOrder(orderId)
      setShowCancelDialog(false)
      await loadOrder()
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to cancel order')
    }
  }

  if (loading) return <Loader text="Loading order details..." />
  if (error && !order) return <ErrorState message={error} onRetry={() => loadOrder()} />
  if (!order) return null

  return (
    <section className="customer-page container">
      {location.state?.orderPlaced && (
        <p className="form-success" role="status">
          {location.state.paymentMethod === 'UPI'
            ? 'UPI demo payment successful. Your order has been placed.'
            : 'Your order has been placed successfully.'}
        </p>
      )}
      {error && <ErrorState message={error} onRetry={() => loadOrder()} />}
      <div className="order-detail-header">
        <div><span className="section-eyebrow">Order #{order._id.slice(-8).toUpperCase()}</span><h1>{order.restaurant?.name}</h1><StatusBadge status={order.status} /></div>
        {canCancel && <Button variant="secondary" onClick={() => setShowCancelDialog(true)}>Cancel order</Button>}
      </div>
      <div className="order-detail-layout">
      <div className="order-detail-main">
      <div className="detail-surface">
        <h2>Items</h2>
        {order.items.map((item) => (
          <div key={item.foodItem} className="order-item-row"><span>{item.quantity} × {item.name}</span><strong>{formatMoney(item.subtotal)}</strong></div>
        ))}
      </div>
      <div className="detail-surface price-breakdown">
        <h2>Payment</h2>
        <div><span>Subtotal</span><span>{formatMoney(order.pricing.itemTotal)}</span></div><div><span>Delivery</span><span>{formatMoney(order.pricing.deliveryFee)}</span></div><div><span>Tax</span><span>{formatMoney(order.pricing.tax)}</span></div><div><span>Discount</span><span>− {formatMoney(order.pricing.discount)}</span></div><div className="price-breakdown__total"><span>Total</span><strong>{formatMoney(order.pricing.grandTotal)}</strong></div>
      </div>
      <div className="detail-surface"><h2>Delivery address</h2><p>{order.deliveryAddress.label}<br />{order.deliveryAddress.street}, {order.deliveryAddress.city}<br />{order.deliveryAddress.state} – {order.deliveryAddress.postalCode}</p></div>
      </div>
      <aside className="detail-surface tracking-surface"><h2>Order journey</h2><OrderTimeline history={visibleTimeline} currentStatus={order.status} />
      {order.deliveryPartner && (
        <div className="courier-card"><span className="user-avatar">{order.deliveryPartner.firstName?.[0]}</span><div><strong>{order.deliveryPartner.firstName} {order.deliveryPartner.lastName}</strong><p>{order.deliveryPartner.phone}</p></div></div>
      )}
      </aside>
      </div>

      <ConfirmDialog
        isOpen={showCancelDialog}
        title="Cancel order"
        message="Are you sure you want to cancel this order?"
        confirmText="Yes, cancel"
        cancelText="No"
        onConfirm={onCancel}
        destructive
        onCancel={() => setShowCancelDialog(false)}
      />
    </section>
  )
}

export default OrderDetailsPage
