import { useEffect, useState } from 'react'
import { fetchAdminDashboard } from '../../api/adminApi.js'
import Loader from '../../components/common/Loader.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'

function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState(null)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetchAdminDashboard()
      setStats(response.data)
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load admin dashboard')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  if (loading) return <Loader text="Loading dashboard..." />
  if (error) return <ErrorState message={error} onRetry={load} />

  return (
    <section className="customer-page">
      <div className="section-head">
        <h1>Admin Dashboard</h1>
        <p>Global platform metrics.</p>
      </div>
      <div className="card-grid">
        <article className="list-card"><h3>Total Customers</h3><p>{stats?.totalCustomers || 0}</p></article>
        <article className="list-card"><h3>Total Restaurants</h3><p>{stats?.totalRestaurants || 0}</p></article>
        <article className="list-card"><h3>Approved Restaurants</h3><p>{stats?.approvedRestaurants || 0}</p></article>
        <article className="list-card"><h3>Total Delivery Partners</h3><p>{stats?.totalDeliveryPartners || 0}</p></article>
        <article className="list-card"><h3>Approved Delivery Partners</h3><p>{stats?.approvedDeliveryPartners || 0}</p></article>
        <article className="list-card"><h3>Total Orders</h3><p>{stats?.totalOrders || 0}</p></article>
        <article className="list-card"><h3>Completed Orders</h3><p>{stats?.completedOrders || 0}</p></article>
        <article className="list-card"><h3>Cancelled or Rejected</h3><p>{stats?.cancelledOrders || 0}</p></article>
        <article className="list-card"><h3>Total Revenue</h3><p>Rs {(stats?.totalRevenue || 0).toFixed(2)}</p></article>
        <article className="list-card"><h3>Pending Restaurant Approvals</h3><p>{stats?.pendingRestaurantApprovals || 0}</p></article>
        <article className="list-card"><h3>Pending Partner Approvals</h3><p>{stats?.pendingDeliveryPartnerApprovals || 0}</p></article>
      </div>
    </section>
  )
}

export default Dashboard
