import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'
import { api, getToken, setToken, setUnauthorizedHandler } from './api'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

const cachedUser = () => {
  try { return getToken() ? JSON.parse(localStorage.getItem('user')) : null } catch { return null }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(cachedUser)
  const [balance, setBalance] = useState(null)
  const [notice, setNotice] = useState('')           // why we signed the person out (shown as a banner)
  const [ready, setReady] = useState(() => !getToken() || !!cachedUser())
  const booted = useRef(false)

  const store = (u) => { localStorage.setItem('user', JSON.stringify(u)); setUser(u) }

  const logout = useCallback((reason = '') => {
    setToken(null)
    localStorage.removeItem('user')
    localStorage.removeItem('expiresAt')
    setUser(null)
    setBalance(null)
    setNotice(reason)
  }, [])

  // Only the server decides whether a token is still good. A 401 anywhere -> ask /api/users/me.
  // NOTE: braces matter - an effect must not return the handler, React would run it as the cleanup (= instant sign-out).
  useEffect(() => {
    setUnauthorizedHandler(async (path) => {
      console.warn('[auth] 401 from', path, '- checking session')
      try { await api('/api/users/me', { check: true }) } catch (e) {
        if (e.status === 401) logout(`The server rejected your login (401 on ${path}). Please sign in again.`)
      }
    })
  }, [logout])

  // On page load: confirm the saved token with the server (and rebuild the profile if it was not cached).
  useEffect(() => {
    if (booted.current) return
    booted.current = true
    if (!getToken()) return
    api('/api/users/me', { check: true })
      .then((u) => { store(u); setReady(true) })
      .catch((e) => {
        if (e.status === 401) logout('Your saved login was rejected by the server (401 on /api/users/me). If this happens right after every login, user-service and api-gateway are using different JWT_SECRET values.')
        setReady(true) // network/other errors: keep the cached user, do not sign out
      })
    // eslint-disable-next-line
  }, [])

  const refreshBalance = useCallback(async () => {
    if (!getToken()) return
    try { setBalance((await api('/api/wallet')).balance) } catch { /* ignore */ }
  }, [])
  useEffect(() => { if (user) refreshBalance() }, [user, refreshBalance])

  const save = (res) => {
    setToken(res.token)
    setNotice('')
    store(res.user)
    setReady(true)
  }
  const login = async (username, password) => save(await api('/auth/login', { method: 'POST', body: { username, password }, auth: false }))
  const register = async (body) => save(await api('/auth/register', { method: 'POST', body, auth: false }))

  return (
    <Ctx.Provider value={{ user, ready, notice, clearNotice: () => setNotice(''), balance, setBalance, refreshBalance, login, register, logout }}>
      {children}
    </Ctx.Provider>
  )
}