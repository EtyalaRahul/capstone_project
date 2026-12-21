import { Outlet } from 'react-router-dom'

function AdminLayout() {
  return (
    <section className="role-layout">
      <div className="container">
        <Outlet />
      </div>
    </section>
  )
}

export default AdminLayout
