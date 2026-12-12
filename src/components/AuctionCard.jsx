import { Link } from 'react-router-dom'
import { img, money, pretty } from '../api'
import Countdown from './Countdown'

const BADGE = { LEADING: ['badge green', 'You are winning'], OUTBID: ['badge red', 'Outbid'], MUST_PAY: ['badge orange', 'Pay now'],
  WON: ['badge green', 'Won'], LOST: ['badge grey', 'Lost'], DEFAULTED: ['badge grey', 'Not paid'], WAITING: ['badge blue', 'Waiting'] }

export default function AuctionCard({ a }) {
  const pic = img(a.images?.[0])
  const badge = BADGE[a.viewerState]
  return (
    <Link to={`/auction/${a.id}`} className="card">
      <div className="card-img">
        {pic ? <img src={pic} alt={a.title} loading="lazy" /> : <div className="noimg">No image</div>}
        {badge && <span className={badge[0]}>{badge[1]}</span>}
      </div>
      <div className="card-body">
        <h3 className="card-title">{a.title}</h3>
        <div className="muted small">{pretty(a.condition)}{a.location ? ` · ${a.location}` : ''}</div>
        <div className="price">{money(a.currentPrice)}</div>
        <div className="small">
          {a.bidCount} {a.bidCount === 1 ? 'bid' : 'bids'}
          {a.status === 'OPEN'
            ? <> · <Countdown end={a.endTime} className="time" /></>
            : <> · <b>{pretty(a.status)}</b></>}
        </div>
        {a.hasReserve && <div className="muted small">{a.reserveMet ? 'Reserve met' : 'Reserve not met'}</div>}
      </div>
    </Link>
  )
}
