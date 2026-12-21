import { Outlet } from 'react-router-dom'

function CustomerLayout() {
  return (
    <section className="role-layout">
      <div className="container">
        <Outlet />
      </div>
    </section>
  )
}

export default CustomerLayout
