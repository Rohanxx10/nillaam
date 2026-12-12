import { Client } from '@stomp/stompjs'
import { WS } from './api'

// Subscribe to a STOMP topic; auto reconnects. Returns an unsubscribe function.
export function subscribe(endpoint, topic, onMessage, onReconnect) {
  let first = true
  const client = new Client({
    brokerURL: WS + endpoint,
    reconnectDelay: 3000,
    onConnect: () => {
      if (!first && onReconnect) onReconnect()
      first = false
      client.subscribe(topic, (m) => {
        try { onMessage(JSON.parse(m.body)) } catch { /* ignore */ }
      })
    },
  })
  client.activate()
  return () => client.deactivate()
}
