import { useEffect, useMemo, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { useCart } from '../../context/CartContext.jsx'

const publicLinks = [
  { to: '/', label: 'Home', end: true },
  { to: '/restaurants', label: 'Restaurants' },
  { to: '/food', label: 'Search' },
]

const roleLinks = {
  CUSTOMER: [
    { to: '/orders', label: 'Orders' },
    { to: '/refunds', label: 'Refunds' },
    { to: '/cart', label: 'Cart', cart: true },
    { to: '/profile', label: 'Profile' },
  ],
  RESTAURANT_OWNER: [
    { to: '/restaurant/dashboard', label: 'Overview' },
    { to: '/restaurant/orders', label: 'Orders' },
    { to: '/restaurant/menu', label: 'Menu' },
    { to: '/restaurant/profile', label: 'Restaurant' },
  ],
  DELIVERY_PARTNER: [
    { to: '/delivery/dashboard', label: 'Overview' },
    { to: '/delivery/orders', label: 'Deliveries' },
    { to: '/delivery/profile', label: 'Profile' },
  ],
  ADMIN: [
    { to: '/admin/dashboard', label: 'Overview' },
    { to: '/admin/restaurants', label: 'Restaurants' },
    { to: '/admin/delivery-partners', label: 'Partners' },
    { to: '/admin/users', label: 'Customers' },
    { to: '/admin/orders', label: 'Orders' },
    { to: '/admin/transactions', label: 'Payments' },
    { to: '/admin/refunds', label: 'Refunds' },
    { to: '/admin/audit-logs', label: 'Audit trail' },
  ],
  FOODIE_HUB_TEAM: [
    { to: '/team/restaurants', label: 'Applications' },
  ],
}

function Navbar() {
  const { isAuthenticated, user, logout } = useAuth()
  const { cart } = useCart()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const links = useMemo(() => {
    if (!isAuthenticated) return publicLinks
    const linksForRole = user?.role === 'CUSTOMER'
      ? [...publicLinks, ...roleLinks.CUSTOMER]
      : roleLinks[user?.role] || publicLinks
    return [
      ...linksForRole,
      { to: '/notifications', label: 'Notifications' },
      { to: '/account/security', label: 'Security' },
    ]
  }, [isAuthenticated, user?.role])
  const cartCount = cart.items.reduce((total, item) => total + item.quantity, 0)

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  const navLinkClass = ({ isActive }) =>
    `site-nav__link${isActive ? ' site-nav__link--active' : ''}`
  const renderLink = (link) => (
    <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClass}>
      <span>{link.label}</span>
      {link.cart && cartCount > 0 && <span className="nav-count">{cartCount}</span>}
    </NavLink>
  )

  return (
    <>
      <header className={`site-header${scrolled ? ' site-header--scrolled' : ''}`}>
        <div className="container site-header__inner">
          <NavLink to="/" className="brand" aria-label="FoodieHub home">
            <span className="brand__mark" aria-hidden="true"><span /></span>
            <span>FoodieHub</span>
          </NavLink>
          <nav aria-label="Main navigation" className="site-nav site-nav--desktop">{links.map(renderLink)}</nav>
          <div className="site-header__actions">
            {isAuthenticated ? (
              <>
                <div className="user-avatar" aria-hidden="true">{user?.firstName?.[0]}{user?.lastName?.[0]}</div>
                <button type="button" className="nav-logout" onClick={logout}>Log out</button>
              </>
            ) : <NavLink className="btn btn--primary btn--sm" to="/login"><span>Sign in</span></NavLink>}
          </div>
          <button type="button" className={`menu-toggle${menuOpen ? ' menu-toggle--open' : ''}`} aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} aria-controls="mobile-menu" onClick={() => setMenuOpen((open) => !open)}>
            <span /><span /><span />
          </button>
        </div>
      </header>
      <div className={`mobile-menu-backdrop${menuOpen ? ' mobile-menu-backdrop--open' : ''}`} onClick={() => setMenuOpen(false)} />
      <aside id="mobile-menu" className={`mobile-menu${menuOpen ? ' mobile-menu--open' : ''}`} aria-hidden={!menuOpen}>
        <div className="mobile-menu__head">
          <span className="mobile-menu__eyebrow">{isAuthenticated ? user?.role?.replaceAll('_', ' ') : 'Explore FoodieHub'}</span>
          {isAuthenticated && <strong>{user.firstName} {user.lastName}</strong>}
        </div>
        <nav aria-label="Mobile navigation" className="mobile-menu__nav">{links.map(renderLink)}</nav>
        <div className="mobile-menu__footer">
          {isAuthenticated ? <button type="button" className="mobile-menu__logout" onClick={logout}>Log out</button> : (
            <><NavLink className="btn btn--primary btn--md btn--full" to="/login"><span>Sign in</span></NavLink><NavLink className="mobile-menu__register" to="/register">Create an account</NavLink></>
          )}
        </div>
      </aside>
    </>
  )
}

export default Navbar
