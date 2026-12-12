import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, fmtDate, img, money, pretty, timeLeft } from '../api'
import { useAuth } from '../auth'
import { subscribe } from '../ws'
import Countdown from '../components/Countdown'

export default function AuctionPage() {
  const { id } = useParams()
  const { user, refreshBalance } = useAuth()
  const nav = useNavigate()
  const [a, setA] = useState(null)
  const [bids, setBids] = useState([])
  const [pic, setPic] = useState(0)
  const [amount, setAmount] = useState('')
  const [msg, setMsg] = useState(null) // {type, text}
  const [busy, setBusy] = useState(false)
  const [short, setShort] = useState(null) // payment shortfall
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    try {
      const [auc, b] = await Promise.all([api(`/api/auctions/${id}`), api(`/api/auctions/${id}/bids`)])
      setA(auc); setBids(b)
      setAmount((cur) => (cur === '' || Number(cur) < auc.nextMinBid ? String(auc.nextMinBid) : cur))
    } catch (e) { setErr(e.message) }
  }, [id])

  useEffect(() => { setA(null); setAmount(''); load() }, [load, user?.username])
  useEffect(() => subscribe('/ws/auctions', `/topic/auctions/${id}`, () => load(), load), [id, load])

  if (err) return <div className="alert error">{err}</div>
  if (!a) return <div className="skeleton detail-skel" />

  const open = a.status === 'OPEN' && !timeLeft(a.endTime).ended
  const vs = a.viewerState

  const bid = async (e) => {
    e.preventDefault()
    setMsg(null); setBusy(true)
    try {
      const r = await api(`/api/auctions/${id}/bids`, { method: 'POST', body: { amount: Number(amount) } })
      setMsg(r.accepted ? { type: 'success', text: 'Your bid was placed!' } : { type: 'error', text: r.message })
      await load()
    } catch (ex) { setMsg({ type: 'error', text: ex.message }) } finally { setBusy(false) }
  }

  const pay = async () => {
    setMsg(null); setBusy(true)
    try {
      await api(`/api/payments/${id}/pay`, { method: 'POST' })
      setShort(null); setMsg({ type: 'success', text: 'Payment complete. Thank you!' })
      refreshBalance(); load()
    } catch (ex) {
      if (ex.status === 402) setShort(ex.data?.shortfall ?? null)
      setMsg({ type: 'error', text: ex.message })
    } finally { setBusy(false) }
  }
  const topUpAndPay = async () => {
    setBusy(true)
    try {
      await api('/api/wallet/topup', { method: 'POST', body: { amount: short } })
      await refreshBalance()
      setBusy(false)
      await pay()
    } catch (ex) { setMsg({ type: 'error', text: ex.message }); setBusy(false) }
  }
  const decline = async () => {
    if (!confirm('Are you sure? The item will be offered to the next bidder.')) return
    try { await api(`/api/payments/${id}/decline`, { method: 'POST' }); setMsg({ type: 'success', text: 'You declined this item.' }); load() }
    catch (ex) { setMsg({ type: 'error', text: ex.message }) }
  }
  const cancel = async () => {
    if (!confirm('Cancel this listing?')) return
    try { await api(`/api/auctions/${id}/cancel`, { method: 'POST' }); load() } catch (ex) { setMsg({ type: 'error', text: ex.message }) }
  }

  const stateBanner = {
    LEADING: ['success', "You're the highest bidder!"],
    OUTBID: ['error', "You've been outbid. Bid again to get back in."],
    WON: ['success', 'You won this item 🎉'],
    WAITING: ['info', 'You are in line. If the top bidder does not pay, this item may come to you.'],
    LOST: ['info', 'You did not win this item.'],
    DEFAULTED: ['error', 'You did not pay in time for this item.'],
  }[vs]

  return (
    <>
      <div className="crumbs small"><Link to="/">Home</Link> › <Link to={`/?category=${a.category}`}>{pretty(a.category)}</Link></div>
      <div className="detail">
        <div className="gallery">
          <div className="gallery-main">
            {a.images?.length ? <img src={img(a.images[pic])} alt={a.title} /> : <div className="noimg">No image</div>}
          </div>
          {a.images?.length > 1 && (
            <div className="thumbs">
              {a.images.map((p, i) => (
                <img key={p} src={img(p)} className={i === pic ? 'on' : ''} onClick={() => setPic(i)} alt="" />
              ))}
            </div>
          )}
        </div>

        <div className="info">
          <h1>{a.title}</h1>
          <div className="muted small">{pretty(a.condition)} · {pretty(a.category)}{a.location ? ` · ${a.location}` : ''}</div>
          <hr />

          <div className="bidbox">
            <div className="row between">
              <span className="muted">{a.bidCount ? 'Current bid:' : 'Starting bid:'}</span>
              <span className="bigprice">{money(a.currentPrice)}</span>
            </div>
            <div className="row between small">
              <span>{a.bidCount} {a.bidCount === 1 ? 'bid' : 'bids'}{a.highestBidder ? ` · top: ${a.highestBidder}` : ''}</span>
              {open ? <span>⏱ <Countdown end={a.endTime} className="time" /> <span className="muted">({fmtDate(a.endTime)})</span></span>
                : <b>{pretty(a.status)}</b>}
            </div>
            {a.hasReserve && <div className={`small ${a.reserveMet ? 'ok' : 'muted'}`}>{a.reserveMet ? '✓ Reserve price met' : 'Reserve price not met'}</div>}

            {stateBanner && <div className={`alert ${stateBanner[0]}`}>{stateBanner[1]}</div>}
            {msg && <div className={`alert ${msg.type}`}>{msg.text}</div>}

            {open && vs !== 'SELLER' && (
              user ? (
                <form onSubmit={bid} className="bidform">
                  <div className="amount"><span>₹</span>
                    <input type="number" min={a.nextMinBid} value={amount} onChange={(e) => setAmount(e.target.value)} required />
                  </div>
                  <button className="btn primary big" disabled={busy}>{busy ? 'Placing…' : 'Place bid'}</button>
                  <div className="muted small">Enter {money(a.nextMinBid)} or more (raise of {money(a.minIncrement)}). A bid in the last minute extends the auction.</div>
                </form>
              ) : <button className="btn primary big" onClick={() => nav('/login', { state: { from: `/auction/${id}` } })}>Sign in to bid</button>
            )}

            {vs === 'MUST_PAY' && a.payment && (
              <div className="paybox">
                <b>Pay {money(a.payment.amount)} to claim this item</b>
                <div className="small">Deadline: <Countdown end={a.payment.deadline} className="time" /> ({fmtDate(a.payment.deadline)})</div>
                {short !== null
                  ? <button className="btn primary big" disabled={busy} onClick={topUpAndPay}>Add {money(short)} and pay</button>
                  : <button className="btn primary big" disabled={busy} onClick={pay}>Pay now from wallet</button>}
                <button className="btn" onClick={decline}>I do not want this item</button>
              </div>
            )}

            {vs === 'SELLER' && (
              <div className="alert info">
                This is your listing.
                {a.status === 'OPEN' && a.bidCount === 0 && <> <button className="link-btn" onClick={cancel}>Cancel listing</button></>}
                {a.status === 'CLOSED' && ' Waiting for the buyer to pay.'}
              </div>
            )}
            {a.status === 'SOLD' && a.winner && <div className="alert info">Sold to {a.winner} for {money(a.currentPrice)}.</div>}
          </div>

          <div className="small muted">Seller: <b>{a.sellerId}</b> · Listed {fmtDate(a.createdAt)} · Item #{a.id}</div>
        </div>
      </div>

      <section className="panel">
        <h2>Description</h2>
        <p className="pre">{a.description}</p>
      </section>

      <section className="panel">
        <h2>Bid history ({bids.length})</h2>
        {bids.length === 0 ? <p className="muted">No bids yet. Be the first!</p> : (
          <table className="table">
            <thead><tr><th>Bidder</th><th>Bid amount</th><th>Date of bid</th><th /></tr></thead>
            <tbody>
              {bids.map((b, i) => (
                <tr key={i} className={b.mine ? 'mine' : ''}>
                  <td>{b.mine ? 'You' : b.bidder}</td>
                  <td><b>{money(b.amount)}</b></td>
                  <td>{fmtDate(b.at)}</td>
                  <td className="muted small">{b.status !== 'ACTIVE' && pretty(b.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}
