import { Outlet } from 'react-router-dom'

//Restaurant Layout
function RestaurantLayout() {
  return (
    <section className="role-layout">
      <div className="container">
        <Outlet />
      </div>
    </section>
  )
}

export default RestaurantLayout
