import { useCallback, useEffect, useState } from 'react'
import { api, fmtDate, money, pretty } from '../api'
import { useAuth } from '../auth'

export default function Wallet() {
  const { balance, setBalance, refreshBalance } = useAuth()
  const [max, setMax] = useState(100000)
  const [amount, setAmount] = useState('1000')
  const [tx, setTx] = useState(null)
  const [msg, setMsg] = useState(null)

  const loadTx = useCallback(() => api('/api/wallet/transactions?size=30').then((r) => setTx(r.items)).catch(() => setTx([])), [])
  useEffect(() => { refreshBalance(); loadTx(); api('/api/wallet').then((w) => setMax(w.maxTopUp)).catch(() => {}) }, [refreshBalance, loadTx])

  const act = (kind) => async () => {
    setMsg(null)
    try {
      const r = await api(`/api/wallet/${kind}`, { method: 'POST', body: { amount: Number(amount) } })
      setBalance(r.balance); loadTx()
      setMsg({ type: 'success', text: kind === 'topup' ? 'Tokens added.' : 'Withdrawal requested.' })
    } catch (e) { setMsg({ type: 'error', text: e.message }) }
  }

  return (
    <div className="narrow">
      <h1>Wallet</h1>
      <div className="panel walletbox">
        <div className="muted">Available tokens</div>
        <div className="bigprice">{balance === null ? '…' : money(balance)}</div>
        <div className="row gap wrap">
          <input type="number" min="1" max={max} value={amount} onChange={(e) => setAmount(e.target.value)} />
          <button className="btn primary" onClick={act('topup')}>Add tokens</button>
          <button className="btn" onClick={act('withdraw')}>Withdraw</button>
        </div>
        <div className="row gap wrap">{[500, 1000, 5000, 10000].map((n) => <button key={n} className="btn small" onClick={() => setAmount(String(n))}>{money(n)}</button>)}</div>
        <div className="muted small">Practice gateway: top-ups always succeed. Max {money(max)} per top-up.</div>
        {msg && <div className={`alert ${msg.type}`}>{msg.text}</div>}
      </div>

      <h2>Statement</h2>
      {!tx ? <div className="skeleton detail-skel" /> : tx.length === 0 ? <p className="empty">No transactions yet.</p> : (
        <table className="table panel">
          <thead><tr><th>Date</th><th>Type</th><th>Note</th><th className="right">Amount</th><th className="right">Balance</th></tr></thead>
          <tbody>{tx.map((t) => (
            <tr key={t.id}>
              <td>{fmtDate(t.createdAt)}</td><td>{pretty(t.kind)}</td><td className="muted small">{t.note}</td>
              <td className={`right ${t.amount >= 0 ? 'ok' : 'neg'}`}>{t.amount >= 0 ? '+' : ''}{money(t.amount).replace('₹-', '-₹')}</td>
              <td className="right">{money(t.balanceAfter)}</td>
            </tr>))}
          </tbody>
        </table>
      )}
    </div>
  )
}
