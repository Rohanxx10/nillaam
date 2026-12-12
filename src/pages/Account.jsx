import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, fmtDate, money, pretty } from '../api'
import AuctionCard from '../components/AuctionCard'

export default function Account() {
  const [tab, setTab] = useState('bids')
  const [data, setData] = useState({})
  const [err, setErr] = useState('')

  useEffect(() => {
    const url = { bids: '/api/auctions/my/bids', selling: '/api/auctions/my/selling', payments: '/api/payments/mine' }[tab]
    setErr('')
    api(url).then((r) => setData((d) => ({ ...d, [tab]: r }))).catch((e) => setErr(e.message))
  }, [tab])

  const list = data[tab]
  return (
    <>
      <h1>My Nilaam</h1>
      <div className="tabs">
        {[['bids', 'Bidding'], ['selling', 'Selling'], ['payments', 'Purchases & payments']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      {err && <div className="alert error">{err}</div>}
      {!list && !err && <div className="skeleton detail-skel" />}
      {list && list.length === 0 && (
        <p className="empty">Nothing here yet. {tab === 'selling' ? <Link to="/sell">List your first item</Link> : <Link to="/">Start browsing</Link>}</p>
      )}
      {list && list.length > 0 && tab !== 'payments' && <div className="grid">{list.map((a) => <AuctionCard key={a.id} a={a} />)}</div>}
      {list && list.length > 0 && tab === 'payments' && (
        <table className="table panel">
          <thead><tr><th>Item</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>{list.map((p) => (
            <tr key={p.id}>
              <td><Link to={`/auction/${p.auctionId}`}>{p.itemTitle}</Link></td>
              <td>{money(p.amount)}</td>
              <td><span className={`badge ${p.status === 'SETTLED' || p.status === 'COMPLETED' ? 'green' : p.status === 'PENDING' ? 'orange' : 'grey'}`}>{pretty(p.status)}</span></td>
              <td>{fmtDate(p.paidAt || p.createdAt)}</td>
            </tr>))}
          </tbody>
        </table>
      )}
    </>
  )
}
