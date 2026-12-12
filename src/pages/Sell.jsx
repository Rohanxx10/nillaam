import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, pretty } from '../api'

const DURATIONS = [['2 minutes (demo)', 120], ['1 hour', 3600], ['1 day', 86400], ['3 days', 259200], ['7 days', 604800]]

export default function Sell() {
  const nav = useNavigate()
  const [meta, setMeta] = useState(null)
  const [f, setF] = useState({ title: '', description: '', category: 'ELECTRONICS', condition: 'USED', location: '',
    startingPrice: '', reservePrice: '', minIncrement: '50', durationSeconds: 86400 })
  const [files, setFiles] = useState([])
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value })

  useEffect(() => { api('/api/auctions/meta', { auth: false }).then(setMeta).catch((e) => setErr(e.message)) }, [])

  const pick = (e) => {
    const max = meta?.maxImages || 5
    setFiles([...files, ...Array.from(e.target.files)].slice(0, max))
    e.target.value = ''
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!files.length) return setErr('Add at least one picture')
    setErr(''); setBusy(true)
    const fd = new FormData()
    Object.entries(f).forEach(([k, v]) => { if (v !== '' && v != null) fd.append(k, v) })
    files.forEach((x) => fd.append('images', x))
    try {
      const a = await api('/api/auctions', { method: 'POST', form: fd })
      nav(`/auction/${a.id}`)
    } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }

  return (
    <div className="narrow">
      <h1>List an item</h1>
      <form className="form panel" onSubmit={submit}>
        <label>Title<input value={f.title} onChange={on('title')} maxLength={120} required /></label>
        <div className="two">
          <label>Category
            <select value={f.category} onChange={on('category')}>{(meta?.categories || []).map((c) => <option key={c} value={c}>{pretty(c)}</option>)}</select>
          </label>
          <label>Condition
            <select value={f.condition} onChange={on('condition')}>{(meta?.conditions || []).map((c) => <option key={c} value={c}>{pretty(c)}</option>)}</select>
          </label>
        </div>
        <label>Description<textarea rows={5} value={f.description} onChange={on('description')} required /></label>
        <label>Location (optional)<input value={f.location} onChange={on('location')} /></label>

        <div>
          <div className="label">Pictures ({files.length}/{meta?.maxImages || 5})</div>
          <div className="previews">
            {files.map((x, i) => (
              <div key={i} className="preview">
                <img src={URL.createObjectURL(x)} alt="" />
                <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))}>×</button>
              </div>
            ))}
            {files.length < (meta?.maxImages || 5) && (
              <label className="preview add">＋<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={pick} /></label>
            )}
          </div>
        </div>

        <div className="two">
          <label>Starting price (₹)<input type="number" min="1" value={f.startingPrice} onChange={on('startingPrice')} required /></label>
          <label>Minimum raise (₹)<input type="number" min="1" value={f.minIncrement} onChange={on('minIncrement')} required /></label>
        </div>
        <div className="two">
          <label>Reserve price (₹, optional, hidden)<input type="number" min="1" value={f.reservePrice} onChange={on('reservePrice')} /></label>
          <label>Duration
            <select value={f.durationSeconds} onChange={on('durationSeconds')}>{DURATIONS.map(([l, v]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
        </div>
        {err && <div className="alert error">{err}</div>}
        <button className="btn primary big" disabled={busy}>{busy ? 'Listing…' : 'List item'}</button>
        <div className="muted small">A 5% platform fee is deducted from the final price when the sale completes.</div>
      </form>
    </div>
  )
}
