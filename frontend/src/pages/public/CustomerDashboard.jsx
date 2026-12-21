import { Link } from 'react-router-dom'

function CustomerDashboard() {
  return (
    <section className="customer-page container">
      <div className="section-head">
        <h1>What are you craving?</h1>
        <p>Discover restaurants and dishes, or check an order already in progress.</p>
      </div>
      <div className="card-grid">
        <article className="list-card">
          <h3>Browse Restaurants</h3>
          <p>Explore approved restaurants and their available menus.</p>
          <Link className="link-button" to="/restaurants">View restaurants</Link>
        </article>
        <article className="list-card">
          <h3>Search Food</h3>
          <p>Find a dish across every active restaurant.</p>
          <Link className="link-button" to="/food">Search dishes</Link>
        </article>
        <article className="list-card">
          <h3>Track Orders</h3>
          <p>See current status and your complete order history.</p>
          <Link className="link-button" to="/orders">My orders</Link>
        </article>
      </div>
    </section>
  )
}

export default CustomerDashboard
