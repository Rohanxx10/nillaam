import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Header from './components/Header'
import Home from './pages/Home'
import AuctionPage from './pages/AuctionPage'
import Login from './pages/Login'
import Sell from './pages/Sell'
import Account from './pages/Account'
import Wallet from './pages/Wallet'
import { useAuth } from './auth'

function Protected({ children }) {
  const { user } = useAuth()
  const loc = useLocation()
  return user ? children : <Navigate to="/login" state={{ from: loc.pathname }} replace />
}

export default function App() {
  return (
    <>
      <Header />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/auction/:id" element={<AuctionPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Login register />} />
          <Route path="/sell" element={<Protected><Sell /></Protected>} />
          <Route path="/account" element={<Protected><Account /></Protected>} />
          <Route path="/wallet" element={<Protected><Wallet /></Protected>} />
          <Route path="*" element={<p className="empty">Page not found.</p>} />
        </Routes>
      </main>
      <footer className="footer">Nilaam · Practice auction platform · 1 token = ₹1 (demo)</footer>
    </>
  )
}
