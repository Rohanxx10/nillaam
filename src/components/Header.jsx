import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api, fmtDate, money } from '../api'
import { useAuth } from '../auth'
import { subscribe } from '../ws'

const CATS = ['ELECTRONICS', 'FASHION', 'COLLECTIBLES', 'HOME', 'VEHICLES', 'ART', 'BOOKS', 'SPORTS', 'OTHER']
const label = (s) => s.charAt(0) + s.slice(1).toLowerCase()

function Bell() {
  const { user, refreshBalance } = useAuth()
  const [count, setCount] = useState(0)
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const nav = useNavigate()
  const box = useRef()

  const loadCount = () => api('/api/notifications/unread-count').then((r) => setCount(r.count)).catch(() => {})
  useEffect(() => {
    loadCount()
    return subscribe('/ws/notifications', `/topic/notifications/${user.username}`, (n) => {
      setCount((c) => c + 1)
      setItems((l) => [n, ...l])
      refreshBalance()
    }, loadCount)
    // eslint-disable-next-line
  }, [user.username])

  useEffect(() => {
    const h = (e) => box.current && !box.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const toggle = async () => {
    const next = !open
    setOpen(next)
    if (next) {
      setItems(await api('/api/notifications').catch(() => []))
      if (count) { await api('/api/notifications/read-all', { method: 'POST' }).catch(() => {}); setCount(0) }
    }
  }

  return (
    <div className="dropdown" ref={box}>
      <button className="icon-btn" onClick={toggle} aria-label="Notifications">
        🔔{count > 0 && <span className="dot">{count > 9 ? '9+' : count}</span>}
      </button>
      {open && (
        <div className="menu notif">
          <div className="menu-title">Notifications</div>
          {items.length === 0 && <div className="empty small">Nothing yet.</div>}
          {items.map((n) => (
            <div key={n.id} className={`notif-item ${n.seen ? '' : 'unseen'}`}
              onClick={() => { setOpen(false); n.auctionId && nav(`/auction/${n.auctionId}`) }}>
              <div>{n.message}</div>
              <div className="muted small">{fmtDate(n.createdAt)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Header() {
  const { user, balance, logout } = useAuth()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const [cat, setCat] = useState(params.get('category') || '')
  const [menu, setMenu] = useState(false)
  const menuRef = useRef()

  useEffect(() => {
    const h = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenu(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const search = (e) => {
    e.preventDefault()
    const p = new URLSearchParams()
    if (q.trim()) p.set('q', q.trim())
    if (cat) p.set('category', cat)
    nav('/?' + p.toString())
  }

  return (
    <header className="header">
      <div className="topbar">
        <div className="container row between">
          <div className="row gap">
            {user ? <span>Hi, <b>{user.fullName?.split(' ')[0] || user.username}</b>!</span>
              : <span>Hi! <Link to="/login">Sign in</Link> or <Link to="/register">register</Link></span>}
            <Link to="/">Daily Deals</Link>
            <Link to="/?sort=newest">Just listed</Link>
          </div>
          <div className="row gap">
            <Link to="/sell">Sell</Link>
            {user && <Link to="/account">My Nilaam</Link>}
            {user && <Link to="/wallet" className="chip">💰 {balance === null ? '…' : money(balance)}</Link>}
            {user && <Bell />}
            {user && (
              <div className="dropdown" ref={menuRef}>
                <button className="link-btn" onClick={() => setMenu(!menu)}>Account ▾</button>
                {menu && (
                  <div className="menu" onClick={() => setMenu(false)}>
                    <Link to="/account">My bids &amp; sales</Link>
                    <Link to="/wallet">Wallet</Link>
                    <button className="link-btn" onClick={() => { logout(); nav('/') }}>Sign out</button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="container mainbar">
        <Link to="/" className="logo"><span>n</span><span>i</span><span>l</span><span>a</span><span>a</span><span>m</span></Link>
        <form className="searchbar" onSubmit={search}>
          <input placeholder="Search for anything" value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">All Categories</option>
            {CATS.map((c) => <option key={c} value={c}>{label(c)}</option>)}
          </select>
          <button type="submit">Search</button>
        </form>
      </div>
      <nav className="catnav">
        <div className="container row">
          {CATS.map((c) => <Link key={c} to={`/?category=${c}`}>{label(c)}</Link>)}
        </div>
      </nav>
    </header>
  )
}
