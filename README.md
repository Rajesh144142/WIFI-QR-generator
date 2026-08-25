# Loylink — Guest Wi-Fi Portal

Restaurant guest Wi-Fi QR setup and captive portal with SQLite persistence.

## Local run

```bash
cd wifi-qr-server
npm install
npm start
```

Open http://localhost:3000

Data is stored in `wifi-qr-server/data/loylink.db`.

## Deploy on Render

1. Push this repo to GitHub.
2. In Render: **New → Web Service** → connect the repo.
3. Settings:

| Setting | Value |
|---|---|
| **Root Directory** | `wifi-qr-server` |
| **Runtime** | Node |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |

4. No environment variables required.

### Mobile test

1. Open your Render URL on your phone.
2. Generate a Wi-Fi QR (admin screen).
3. Tap **Demo Customer Journey** and complete the portal flow.
4. Returning guest: `+963` / `912345678` (Rajesh).
5. Use your own number once, then again — you should be recognised.

### Note on Render free tier

The SQLite file lives on the service disk. On the free plan it can reset when the service sleeps or redeploys. For longer persistence later, add a Render persistent disk or move to a hosted database.
