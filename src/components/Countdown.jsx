import { useEffect, useState } from 'react'
import { timeLeft } from '../api'

export default function Countdown({ end, className = '' }) {
  const [, tick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [])
  const t = timeLeft(end)
  return <span className={`${className} ${t.urgent ? 'urgent' : ''}`}>{t.text}{!t.ended && ' left'}</span>
}
