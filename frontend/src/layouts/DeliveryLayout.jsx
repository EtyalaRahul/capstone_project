import { Outlet } from 'react-router-dom'

function DeliveryLayout() {
  return (
    <section className="role-layout">
      <div className="container">
        <Outlet />
      </div>
    </section>
  )
}

export default DeliveryLayout
