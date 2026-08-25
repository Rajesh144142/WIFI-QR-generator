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

---

## How to test the project completely

Use either local (`http://localhost:3000`) or your Render URL. On a phone, prefer the Render URL (or your computer’s LAN IP if testing locally on the same Wi‑Fi).

### 1. Admin — Guest Wi-Fi Setup

1. Open the app home page.
2. Confirm you see **Loylink** and **Guest Wi-Fi Setup**.
3. Enter:
   - **Wi-Fi Name (SSID):** e.g. `Olive Grove Guest`
   - **Wi-Fi Password:** e.g. `guest1234`
   - **Security Type:** `WPA / WPA2`
4. Click **Generate Wi-Fi QR Code**.
5. Confirm:
   - **Guest portal QR** appears (this is the one guests should scan)
   - Portal URL is shown under the QR
   - Optional smaller **Wi-Fi join QR** also appears (joins the network only)
6. On your phone, scan the **guest portal QR** — it should open the phone-number screen, not just join Wi-Fi.
7. Test buttons:
   - **Download** / **Print** — portal QR
   - **Download Wi-Fi join QR** — network-only QR
   - **Regenerate** — creates both again
   - **Preview portal on this device** — opens the portal without scanning

#### Why two QR codes?

| QR | What happens when scanned |
|---|---|
| **Guest portal QR** (main) | Opens Loylink so the guest can enter details |
| **Wi-Fi join QR** (optional) | Only joins the Wi-Fi network (phone OS behaviour) |

In a live restaurant, a Wi-Fi controller would redirect guests to the portal after they join the network. Until that integration exists, print/use the **guest portal QR** for testing on mobile.

#### Validation checks

| Action | Expected |
|---|---|
| Generate with empty SSID | Error: Wi-Fi name required |
| Secured network with empty password | Error: password required |
| Switch to **Open Network** | Password field disabled; QR generates without password |

---

### 2. Start the guest journey

**Option A — phone:** scan the **guest portal QR** (or open `https://YOUR-URL/?portal=1`).

**Option B — same device:** click **Preview portal on this device**.

Confirm the captive portal opens with progress steps:  
**Connect → Identify → Welcome → Online**

---

### 3. New customer flow

1. On the welcome screen, confirm:
   - Restaurant welcome message
   - Status: **Wi-Fi connected • Internet access pending**
2. Choose a country code and enter a **new** mobile number (one you have not used before).
3. Tap **Continue**.
4. Confirm loading: **Looking for your account…**
5. Confirm recognition screen: **Welcome to Loylink!** / guest profile created.
6. Confirm offer screen shows:
   - Welcome offer / **10% OFF YOUR NEXT ORDER**
   - Code `WELCOME10`
   - Copy button works (toast: code copied)
   - Expiry and loyalty points
7. Try **Connect to Internet** without ticking terms → button stays disabled / terms hint shown.
8. Tick **I agree to the Guest Wi-Fi Terms and Privacy Policy**.
9. Optionally open Terms / Privacy links and close them.
10. Tap **Connect to Internet**.
11. Confirm success screen:
    - **You're Online!**
    - **Connected** badge
    - **Free guest Wi-Fi is now active**

---

### 4. Returning customer flow

1. Refresh the page (or redeploy URL) and generate QR again if needed.
2. Start **Demo Customer Journey** again.
3. Enter the **same number** you used in step 3, **or** the seeded guest:
   - Country: `+963`
   - Number: `912345678`
4. Confirm recognition: **Welcome back, Rajesh** (seeded) or welcome back for your number after first visit.
5. Complete terms → connect → success again.

---

### 5. SQLite persistence check

1. Complete at least one full guest journey.
2. Open: `http://localhost:3000/api/demo-data`  
   (or `https://YOUR-RENDER-URL/api/demo-data`)
3. Confirm JSON includes:
   - Your customer under `customers`
   - Matching visit(s) under `visits`
   - Visit `internetStatus` is `GRANTED` after a successful connect
4. Restart the local server and open `/api/demo-data` again — data should still be there.

---

### 6. API smoke tests (optional)

With the server running:

| Method | URL | Body | Expected |
|---|---|---|---|
| `POST` | `/api/generate-wifi-qr` | `{ "ssid": "Test", "password": "pass", "security": "WPA" }` | `success: true`, `qrCode` |
| `POST` | `/api/identify-customer` | `{ "phoneNumber": "+911234567890" }` | customer created or found |
| `POST` | `/api/create-visit` | `{ "customerId": 1 }` | visit with `internetStatus: "BLOCKED"` |
| `GET` | `/api/offers` | — | welcome offer JSON |
| `POST` | `/api/accept-terms` | `{ "visitId": 1 }` | terms accepted |
| `POST` | `/api/authorise-internet` | `{ "visitId": 1 }` | `internetStatus: "GRANTED"` |

Authorise must fail if terms were not accepted first.

---

### 7. Mobile test (phone)

1. Deploy to Render (see below) or use your machine’s local IP on the same Wi‑Fi.
2. Open the URL in the phone browser.
3. Confirm admin layout is usable on a small screen.
4. Generate QR → start **Demo Customer Journey**.
5. Complete new-customer and returning-customer flows with your real number.
6. Confirm large buttons, phone input, and success screen are easy to use with touch.

---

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
5. After deploy is Live, open the Render URL and run the full test checklist above.

### Note on Render free tier

The SQLite file lives on the service disk. On the free plan it can reset when the service sleeps or redeploys. For longer persistence later, add a Render persistent disk or move to a hosted database.
