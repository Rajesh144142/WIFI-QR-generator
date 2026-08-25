# Loylink — Guest Wi-Fi Portal (Demo)

Restaurant guest Wi-Fi QR setup and captive portal demo.

## Local run

```bash
cd wifi-qr-server
npm install
npm start
```

Open http://localhost:3000

## Deploy on Render

1. Push this repo to GitHub.
2. In [Render](https://render.com): **New → Web Service** → connect the repo.
3. Use these settings:

| Setting | Value |
|---|---|
| **Root Directory** | `wifi-qr-server` |
| **Runtime** | Node |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |

4. Create the service. Render sets `PORT` automatically.

### Notes

- Demo customer/visit data is **in memory** and resets when the service restarts.
- Returning guest demo number: `+963` / `912345678` (Rajesh).
