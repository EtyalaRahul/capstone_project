import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchOwnerDashboard } from '../../api/restaurantOwnerApi.js'
import { fetchMyRestaurant } from '../../api/restaurantOwnerApi.js'
import Loader from '../../components/common/Loader.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'

function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [restaurant, setRestaurant] = useState(null)
  const [stats, setStats] = useState(null)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const restaurantResponse = await fetchMyRestaurant()
      const ownRestaurant = restaurantResponse.data || null
      setRestaurant(ownRestaurant)

      if (!ownRestaurant) {
        setStats(null)
        return
      }

      if (ownRestaurant.approvalStatus !== 'APPROVED' || !ownRestaurant.isActive) {
        setStats(null)
        return
      }

      const response = await fetchOwnerDashboard()
      setStats(response.data)
    } catch (err) {
      if (err?.response?.status === 403) {
        setError(err?.response?.data?.message || 'Restaurant approval pending')
      } else {
        setError(err?.response?.data?.message || 'Failed to load restaurant dashboard')
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  if (loading) return <Loader text="Loading dashboard..." />
  if (error) return <ErrorState message={error} onRetry={load} />

  if (!restaurant) {
    return (
      <section className="customer-page">
        <div className="section-head">
          <h1>Restaurant Dashboard</h1>
          <p>Create your restaurant profile to start onboarding.</p>
        </div>
        <EmptyState title="No restaurant profile yet" description="Add your restaurant details to submit for admin approval." />
        <div style={{ marginTop: '1rem' }}>
          <Link className="btn btn--primary btn--md" to="/restaurant/profile">Create Profile</Link>
        </div>
      </section>
    )
  }

  if (restaurant.approvalStatus !== 'APPROVED' || !restaurant.isActive) {
    const isPending = restaurant.approvalStatus === 'PENDING'
    const isRejected = restaurant.approvalStatus === 'REJECTED'
    const title = isPending
      ? 'Waiting For Admin Approval'
      : isRejected
        ? 'Approval Rejected'
        : 'Restaurant Inactive'
    const description = isPending
      ? 'Your restaurant has been submitted successfully. Please wait while admin reviews your profile.'
      : isRejected
        ? 'Your restaurant was rejected. Update your profile and resubmit for approval.'
        : 'Your restaurant is currently inactive. Contact admin for access.'

    return (
      <section className="customer-page">
        <div className="section-head">
          <h1>Restaurant Dashboard</h1>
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

  return (
    <section className="customer-page">
      <div className="section-head">
        <h1>Restaurant Dashboard</h1>
        <p>Daily business snapshot.</p>
      </div>
      <div className="card-grid">
        <article className="list-card"><h3>Total Orders</h3><p>{stats?.totalOrders || 0}</p></article>
        <article className="list-card"><h3>Today's Orders</h3><p>{stats?.todayOrders || 0}</p></article>
        <article className="list-card"><h3>Today's Revenue</h3><p>Rs {(stats?.todayRevenue || 0).toFixed(2)}</p></article>
        <article className="list-card"><h3>Pending Orders</h3><p>{stats?.pendingOrders || 0}</p></article>
        <article className="list-card"><h3>Completed Orders</h3><p>{stats?.completedOrders || 0}</p></article>
        <article className="list-card"><h3>Food Items</h3><p>{stats?.totalFoodItems || 0}</p></article>
      </div>
    </section>
  )
}

export default Dashboard
