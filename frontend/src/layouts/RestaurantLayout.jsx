import { Outlet } from 'react-router-dom'

//RestaurantLayout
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
