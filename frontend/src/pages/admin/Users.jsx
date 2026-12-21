import { useCallback, useEffect, useState } from 'react'
import { createAdminTeamMember, fetchAdminUsers, updateAdminUserStatus } from '../../api/adminApi.js'
import Loader from '../../components/common/Loader.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import Button from '../../components/common/Button.jsx'
import Input from '../../components/common/Input.jsx'

function Users() {
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [users, setUsers] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [teamMember, setTeamMember] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
  })

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetchAdminUsers({ page, limit: 10, search, role })
      setUsers(response.data || [])
      setPagination(response.pagination || null)
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [page, search, role])

  useEffect(() => {
    load()
  }, [load])

  const toggle = async (user) => {
    try {
      await updateAdminUserStatus(user._id, !user.isActive)
      await load()
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update user status')
    }
  }

  const createTeamAccount = async (event) => {
    event.preventDefault()
    setError('')
    try {
      await createAdminTeamMember(teamMember)
      setTeamMember({ firstName: '', lastName: '', email: '', phone: '', password: '' })
      await load()
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Failed to create team member')
    }
  }

  return (
    <section className="customer-page">
      <div className="section-head">
        <h1>Users</h1>
        <p>Search, filter and manage users.</p>
      </div>

      <div className="filter-grid">
        <Input label="Search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="name, email, phone" />
        <div className="input-group">
          <label htmlFor="role-filter" className="input-label">Role</label>
          <select id="role-filter" className="input" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All</option>
            <option value="CUSTOMER">Customer</option>
            <option value="RESTAURANT_OWNER">Restaurant Owner</option>
            <option value="DELIVERY_PARTNER">Delivery Partner</option>
            <option value="FOODIE_HUB_TEAM">Foodie Hub Team</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
        <div style={{ alignSelf: 'end' }}>
          <Button onClick={() => { setPage(1); load() }}>Apply</Button>
        </div>
      </div>

      <form className="detail-surface" onSubmit={createTeamAccount}>
        <h2>Create Foodie Hub team account</h2>
        <div className="filter-grid">
          <Input label="First name" value={teamMember.firstName} onChange={(event) => setTeamMember((current) => ({ ...current, firstName: event.target.value }))} required />
          <Input label="Last name" value={teamMember.lastName} onChange={(event) => setTeamMember((current) => ({ ...current, lastName: event.target.value }))} required />
          <Input label="Email" type="email" value={teamMember.email} onChange={(event) => setTeamMember((current) => ({ ...current, email: event.target.value }))} required />
          <Input label="Phone" value={teamMember.phone} onChange={(event) => setTeamMember((current) => ({ ...current, phone: event.target.value }))} required />
          <Input label="Temporary password (8+ characters)" type="password" minLength="8" value={teamMember.password} onChange={(event) => setTeamMember((current) => ({ ...current, password: event.target.value }))} required />
        </div>
        <Button type="submit">Create team account</Button>
      </form>

      {loading && <Loader text="Loading users..." />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && users.length === 0 && <EmptyState title="No users" />}

      {!loading && !error && users.length > 0 && (
        <>
          <div className="list-stack">
            {users.map((user) => (
              <article key={user._id} className="list-card">
                <div>
                  <h3>{user.firstName} {user.lastName}</h3>
                  <p>{user.email}</p>
                  <p>{user.phone}</p>
                  <p>Role: {user.role}</p>
                  <p>Status: {user.isActive ? 'Active' : 'Inactive'}</p>
                </div>
                <div>
                  <Button size="sm" variant="secondary" onClick={() => toggle(user)}>
                    {user.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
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

export default Users
