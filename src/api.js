export const API = import.meta.env.VITE_API_URL || 'https://fluffy-computing-machine-69xxqqgjj4524jvx-8080.app.github.dev'
export const WS = API.replace(/^http/, 'ws')

let clockOffset = 0 // server time - local time (ms)
export const serverNow = () => Date.now() + clockOffset

export const getToken = () => localStorage.getItem('token')
export const setToken = (t) => (t ? localStorage.setItem('token', t) : localStorage.removeItem('token'))

let onUnauthorized = () => {}
export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn)

export class ApiError extends Error {
  constructor(status, message, data, cid) {
    super(message)
    this.status = status
    this.data = data
    this.correlationId = cid
  }
}

export async function api(path, { method = 'GET', body, form, auth = true } = {}) {
  const headers = {}
  const token = getToken()
  if (token && auth) headers.Authorization = `Bearer ${token}`
  let payload
  if (form) payload = form
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  let res
  try {
    res = await fetch(API + path, { method, headers, body: payload })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Is the gateway running on ' + API + '?')
  }
  const d = res.headers.get('Date')
  if (d) clockOffset = new Date(d).getTime() - Date.now()
  const cid = res.headers.get('X-Correlation-Id')
  if (res.status === 204) return null
  let data = null
  try { data = await res.json() } catch { /* empty */ }
  if (!res.ok && !(path.endsWith('/bids') && res.status === 409)) {
    if (res.status === 401 && token) onUnauthorized()
    throw new ApiError(res.status, data?.error || data?.message || `Something went wrong (${res.status})`, data, cid)
  }
  if (res.status === 409 && data) data._status = 409
  return data
}

export const img = (p) => (p ? (p.startsWith('http') ? p : API + p) : null)
export const money = (n) => '₹' + Number(n ?? 0).toLocaleString('en-IN')
export const fmtDate = (s) =>
  s ? new Date(s).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''
export const pretty = (s) => (s || '').toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())

export function timeLeft(end) {
  const ms = new Date(end).getTime() - serverNow()
  if (ms <= 0) return { text: 'Ended', ended: true, urgent: false }
  const s = Math.floor(ms / 1000)
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60
  let text
  if (d > 0) text = `${d}d ${h}h`
  else if (h > 0) text = `${h}h ${m}m`
  else text = `${m}m ${String(sec).padStart(2, '0')}s`
  return { text, ended: false, urgent: s < 3600 }
}
