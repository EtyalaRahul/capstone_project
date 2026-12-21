import { useEffect, useState } from 'react'
import { fetchDeliveryDashboard } from '../../api/deliveryApi.js'
import Loader from '../../components/common/Loader.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

function Dashboard() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState(null)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetchDeliveryDashboard()
      setStats(response.data)
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load delivery dashboard')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user?.isApproved !== 'APPROVED') {
      setLoading(false)
      return
    }
    load()
  }, [user?.isApproved])

  if (user?.isApproved !== 'APPROVED') {
    const rejected = user?.isApproved === 'REJECTED'
    return (
      <section className="customer-page">
        <div className="section-head">
          <h1>{rejected ? 'Delivery Partner Registration Rejected' : 'Delivery Partner Account Pending Approval'}</h1>
          <p>
            {rejected
              ? 'Your delivery partner registration was rejected. Update your profile and contact the administrator.'
              : 'Your account has been submitted. You can start accepting deliveries after admin approval.'}
          </p>
        </div>
        <article className="list-card">
          <h3>Status: {user?.isApproved}</h3>
        </article>
      </section>
    )
  }

  if (loading) return <Loader text="Loading dashboard..." />
  if (error) return <ErrorState message={error} onRetry={load} />

  return (
    <section className="customer-page">
      <div className="section-head">
        <h1>Delivery Dashboard</h1>
        <p>Overview of your delivery workload.</p>
      </div>
      <div className="card-grid">
        <article className="list-card"><h3>Available Deliveries</h3><p>{stats?.availableOrders || 0}</p></article>
        <article className="list-card"><h3>Active Deliveries</h3><p>{stats?.assignedOrders || 0}</p></article>
        <article className="list-card"><h3>Completed Deliveries</h3><p>{stats?.completedDeliveries || 0}</p></article>
      </div>
    </section>
  )
}

export default Dashboard
