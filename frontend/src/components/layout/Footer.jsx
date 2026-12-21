import { Link } from 'react-router-dom'

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div>
          <strong className="site-footer__brand">FoodieHub</strong>
          <p>Good food, delivered with care.</p>
        </div>
        <nav className="site-footer__links" aria-label="Footer navigation">
          <Link to="/restaurants">Restaurants</Link>
          <Link to="/food">Search food</Link>
          <Link to="/orders">Track order</Link>
        </nav>
        <p>© {new Date().getFullYear()} FoodieHub</p>
      </div>
    </footer>
  )
}

export default Footer
