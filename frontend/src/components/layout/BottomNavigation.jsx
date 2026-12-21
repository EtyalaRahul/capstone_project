import { NavLink } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { useCart } from '../../context/CartContext.jsx'

const tabs = [
  { to: '/', label: 'Home', icon: '⌂' },
  { to: '/food', label: 'Search', icon: '⌕' },
  { to: '/orders', label: 'Orders', icon: '▤' },
  { to: '/cart', label: 'Cart', icon: '▱' },
]

function BottomNavigation() {
  const { user } = useAuth()
  const { cart } = useCart()

  if (user?.role !== 'CUSTOMER') return null

  return (
    <nav className="bottom-nav" aria-label="Customer navigation">
      {tabs.map((tab) => (
        <NavLink key={tab.to} to={tab.to} end={tab.to === '/'} className={({ isActive }) => `bottom-nav__item${isActive ? ' bottom-nav__item--active' : ''}`}>
          <span className="bottom-nav__icon" aria-hidden="true">{tab.icon}</span>
          <span>{tab.label}{tab.to === '/cart' && cart.items.length ? ` (${cart.items.length})` : ''}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export default BottomNavigation