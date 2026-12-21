import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchNotifications, markNotificationRead } from '../../api/notificationApi.js'
import EmptyState from '../../components/common/EmptyState.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import Loader from '../../components/common/Loader.jsx'
import Button from '../../components/common/Button.jsx'

const destinationByType = {
  DELIVERY_ASSIGNMENT: '/delivery/orders',
  DELIVERY_ASSIGNMENT_PENDING: '/admin/orders',
  DELIVERY_APPLICATION_UPDATE: '/delivery/profile',
  ORDER_UPDATE: '/orders',
  REFUND_UPDATE: '/refunds',
  REFUND_CLAIM_SUBMITTED: '/admin/refunds',
  RESTAURANT_APPLICATION_UPDATE: '/restaurant/profile',
}

function Notifications() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetchNotifications()
      setNotifications(response.data || [])
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Could not load notifications.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const markRead = async (notification) => {
    setBusy(notification._id)
    setError('')
    try {
      await markNotificationRead(notification._id)
      setNotifications((current) => current.map((item) => (
        item._id === notification._id ? { ...item, isRead: true } : item
      )))
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Could not mark notification as read.')
    } finally {
      setBusy('')
    }
  }

  return (
    <section className="customer-page container">
      <div className="section-head">
        <h1>Notifications</h1>
        <p>Order progress, application updates, and Foodie Hub review activity.</p>
      </div>
      {error && <ErrorState message={error} onRetry={load} />}
      {loading && <Loader text="Loading notifications..." />}
      {!loading && !error && !notifications.length && <EmptyState title="You're all caught up" />}
      {!loading && notifications.length > 0 && (
        <div className="list-stack">
          {notifications.map((notification) => (
            <article className="list-card" key={notification._id}>
              <div>
                <h2>{notification.type.replaceAll('_', ' ')}</h2>
                <p>{notification.message}</p>
                <p>{new Date(notification.createdAt).toLocaleString()}</p>
                <Link to={destinationByType[notification.type] || '/'}>View related activity</Link>
              </div>
              {!notification.isRead && (
                <Button
                  size="sm"
                  variant="secondary"
                  loading={busy === notification._id}
                  onClick={() => markRead(notification)}
                >Mark read</Button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default Notifications
