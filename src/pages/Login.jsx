import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'

export default function Login({ register = false }) {
  const { login, register: doRegister } = useAuth()
  const nav = useNavigate()
  const from = useLocation().state?.from || '/'
  const [f, setF] = useState({ username: '', password: '', email: '', fullName: '', phone: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      if (register) await doRegister({ ...f, phone: f.phone || undefined })
      else await login(f.username, f.password)
      nav(from, { replace: true })
    } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }

  return (
    <div className="auth-box">
      <h1>{register ? 'Create your account' : 'Sign in to Nilaam'}</h1>
      <form onSubmit={submit} className="form">
        {register && <>
          <label>Full name<input value={f.fullName} onChange={on('fullName')} required /></label>
          <label>Email<input type="email" value={f.email} onChange={on('email')} required /></label>
          <label>Phone (optional)<input value={f.phone} onChange={on('phone')} /></label>
        </>}
        <label>Username<input value={f.username} onChange={on('username')} autoCapitalize="none" required
          placeholder={register ? 'a-z, 0-9, _ (3-20)' : ''} /></label>
        <label>Password<input type="password" value={f.password} onChange={on('password')} required
          placeholder={register ? '8+ characters with a letter and number' : ''} /></label>
        {err && <div className="alert error">{err}</div>}
        <button className="btn primary big" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
      </form>
      <p className="center small">
        {register ? <>Already have an account? <Link to="/login">Sign in</Link></> : <>New here? <Link to="/register">Create an account</Link></>}
      </p>
    </div>
  )
}
