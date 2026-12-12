# Nilaam UI (React + Vite)

Frontend for the `auction-platform` backend, styled after eBay's auction layout.

## Run
```bash
# 1. start the backend (docker compose up -d && ./run-all.sh) – gateway on :8080
# 2. frontend
npm install
cp .env.example .env      # change VITE_API_URL if the gateway is elsewhere
npm run dev               # http://localhost:5173  (already allowed by the gateway CORS)
```

## Pages
| Route | What |
|---|---|
| `/` | Browse: search, category, sort, paging, live countdowns |
| `/auction/:id` | Gallery, bid box, live price via WebSocket, bid history, pay / decline / cancel |
| `/sell` | List an item (multipart, 1-5 pictures, reserve, duration) |
| `/account` | My bids, my listings, purchases & payments |
| `/wallet` | Balance, add tokens, withdraw, statement |
| `/login`, `/register` | Auth (JWT in localStorage; 401 signs you out) |

Header bell = live notifications (STOMP `/topic/notifications/{username}`).
