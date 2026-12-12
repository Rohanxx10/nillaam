import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api, pretty } from '../api'
import AuctionCard from '../components/AuctionCard'

const SORTS = [['ending', 'Time: ending soonest'], ['newest', 'Time: newly listed'], ['priceAsc', 'Price: lowest first'],
  ['priceDesc', 'Price: highest first'], ['popular', 'Most bids']]

export default function Home() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || '', category = params.get('category') || ''
  const sort = params.get('sort') || 'ending', page = Number(params.get('page') || 0)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setData(null); setError('')
    const p = new URLSearchParams({ status: 'OPEN', sort, page, size: 12 })
    if (q) p.set('q', q)
    if (category) p.set('category', category)
    api('/api/auctions?' + p, { auth: true }).then(setData).catch((e) => setError(e.message))
  }, [q, category, sort, page])

  const set = (k, v) => {
    const n = new URLSearchParams(params)
    v ? n.set(k, v) : n.delete(k)
    if (k !== 'page') n.delete('page')
    setParams(n)
  }

  return (
    <>
      {!q && !category && (
        <section className="hero">
          <h1>Bid. Win. Save.</h1>
          <p>Thousands of items ending soon — place a bid before time runs out.</p>
        </section>
      )}
      <div className="row between wrap results-head">
        <h2>
          {q ? <>Results for “{q}”</> : category ? pretty(category) : 'Ending soon'}
          {data && <span className="muted small"> &nbsp;{data.total} {data.total === 1 ? 'item' : 'items'}</span>}
        </h2>
        <label className="small">Sort:&nbsp;
          <select value={sort} onChange={(e) => set('sort', e.target.value)}>
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>

      {error && <div className="alert error">{error}</div>}
      {!data && !error && <div className="grid">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="card skeleton" />)}</div>}
      {data && data.items.length === 0 && <p className="empty">No auctions found. Try a different search.</p>}
      {data && data.items.length > 0 && <div className="grid">{data.items.map((a) => <AuctionCard key={a.id} a={a} />)}</div>}

      {data && data.totalPages > 1 && (
        <div className="pager">
          <button className="btn" disabled={page <= 0} onClick={() => set('page', page - 1)}>‹ Previous</button>
          <span>Page {page + 1} of {data.totalPages}</span>
          <button className="btn" disabled={page + 1 >= data.totalPages} onClick={() => set('page', page + 1)}>Next ›</button>
        </div>
      )}
    </>
  )
}
