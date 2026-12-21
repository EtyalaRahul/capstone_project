import { Outlet } from 'react-router-dom'
import Navbar from './Navbar.jsx'
import Footer from './Footer.jsx'
import BottomNavigation from './BottomNavigation.jsx'
import CustomerSupportChat from './CustomerSupportChat.jsx'

function MainLayout() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navbar />
      <main className="app-main" id="main-content">
        <Outlet />
      </main>
      <Footer />
      <BottomNavigation />
      <CustomerSupportChat />
    </div>
  )
}

export default MainLayout
