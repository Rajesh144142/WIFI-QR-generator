const express = require("express");
const QRCode = require("qrcode");
const cors = require("cors");
const path = require("path");
const { db, mapVisit } = require("./db");

const app = express();

const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function escapeWifiValue(value) {
  return String(value).replace(/([\\;,:"])/g, "\\$1");
}

// --------------------------------------------------
// STEP 1: GENERATE WI-FI QR CODE
// --------------------------------------------------

app.post("/api/generate-wifi-qr", async (req, res) => {
  try {
    const {
      ssid,
      password,
      security = "WPA",
    } = req.body;

    if (!ssid) {
      return res.status(400).json({
        success: false,
        message: "Wi-Fi name is required",
      });
    }

    const wifiData =
      `WIFI:` +
      `T:${escapeWifiValue(security)};` +
      `S:${escapeWifiValue(ssid)};` +
      `P:${escapeWifiValue(password || "")};;`;

    const host = req.get("x-forwarded-host") || req.get("host");
    const proto = req.get("x-forwarded-proto") || req.protocol;
    const portalUrl = `${proto}://${host}/?portal=1`;

    const [wifiQrCode, portalQrCode] = await Promise.all([
      QRCode.toDataURL(wifiData),
      QRCode.toDataURL(portalUrl),
    ]);

    res.json({
      success: true,
      wifiData,
      portalUrl,
      // Primary QR guests should scan — opens the captive portal
      qrCode: portalQrCode,
      portalQrCode,
      // Secondary QR — joins the Wi-Fi network only (no portal redirect)
      wifiQrCode,
    });
  } catch (error) {
    console.error("QR generation error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to generate QR code",
    });
  }
});

// --------------------------------------------------
// STEP 2: IDENTIFY OR CREATE CUSTOMER
// --------------------------------------------------

app.post("/api/identify-customer", (req, res) => {
  const { phoneNumber } = req.body;

  if (!phoneNumber) {
    return res.status(400).json({
      success: false,
      message: "Phone number is required",
    });
  }

  let customer = db
    .prepare("SELECT * FROM customers WHERE phoneNumber = ?")
    .get(phoneNumber);

  let isNewCustomer = false;

  if (!customer) {
    const createdAt = new Date().toISOString();
    const result = db
      .prepare(
        `INSERT INTO customers (phoneNumber, name, loyaltyPoints, createdAt)
         VALUES (?, ?, ?, ?)`
      )
      .run(phoneNumber, "Guest", 0, createdAt);

    customer = {
      id: Number(result.lastInsertRowid),
      phoneNumber,
      name: "Guest",
      loyaltyPoints: 0,
      createdAt,
    };

    isNewCustomer = true;
  }

  res.json({
    success: true,
    customer,
    isNewCustomer,
  });
});

// --------------------------------------------------
// STEP 3: CREATE RESTAURANT VISIT
// --------------------------------------------------

app.post("/api/create-visit", (req, res) => {
  const {
    customerId,
    restaurantId = 1,
  } = req.body;

  if (!customerId) {
    return res.status(400).json({
      success: false,
      message: "Customer ID is required",
    });
  }

  const customer = db
    .prepare("SELECT id FROM customers WHERE id = ?")
    .get(Number(customerId));

  if (!customer) {
    return res.status(404).json({
      success: false,
      message: "Customer not found",
    });
  }

  const createdAt = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO visits (
         customerId, restaurantId, internetStatus, termsAccepted, createdAt
       ) VALUES (?, ?, 'BLOCKED', 0, ?)`
    )
    .run(Number(customerId), Number(restaurantId), createdAt);

  const visit = mapVisit(
    db.prepare("SELECT * FROM visits WHERE id = ?").get(result.lastInsertRowid)
  );

  res.json({
    success: true,
    visit,
  });
});

// --------------------------------------------------
// STEP 4: GET OFFER
// --------------------------------------------------

app.get("/api/offers", (req, res) => {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  res.json({
    success: true,

    offer: {
      id: 1,
      title: "Welcome Offer",
      headline: "10% OFF YOUR NEXT ORDER",
      description:
        "Enjoy an exclusive reward from our restaurant.",
      code: "WELCOME10",
      loyaltyPoints: 50,
      expiresAt: expiresAt.toISOString(),
    },
  });
});

// --------------------------------------------------
// STEP 5: ACCEPT TERMS
// --------------------------------------------------

app.post("/api/accept-terms", (req, res) => {
  const { visitId } = req.body;

  const visit = db
    .prepare("SELECT * FROM visits WHERE id = ?")
    .get(Number(visitId));

  if (!visit) {
    return res.status(404).json({
      success: false,
      message: "Visit not found",
    });
  }

  const termsAcceptedAt = new Date().toISOString();

  db.prepare(
    `UPDATE visits
     SET termsAccepted = 1, termsAcceptedAt = ?
     WHERE id = ?`
  ).run(termsAcceptedAt, Number(visitId));

  res.json({
    success: true,
    message: "Terms accepted",
  });
});

// --------------------------------------------------
// STEP 6: AUTHORISE INTERNET
// --------------------------------------------------

app.post("/api/authorise-internet", (req, res) => {
  const { visitId } = req.body;

  const visit = db
    .prepare("SELECT * FROM visits WHERE id = ?")
    .get(Number(visitId));

  if (!visit) {
    return res.status(404).json({
      success: false,
      message: "Visit not found",
    });
  }

  if (!visit.termsAccepted) {
    return res.status(400).json({
      success: false,
      message: "Terms must be accepted first",
    });
  }

  const internetGrantedAt = new Date().toISOString();

  db.prepare(
    `UPDATE visits
     SET internetStatus = 'GRANTED', internetGrantedAt = ?
     WHERE id = ?`
  ).run(internetGrantedAt, Number(visitId));

  const updated = mapVisit(
    db.prepare("SELECT * FROM visits WHERE id = ?").get(Number(visitId))
  );

  res.json({
    success: true,
    message: "Internet access granted",
    visit: updated,
  });
});

// --------------------------------------------------
// VIEW DATA
// --------------------------------------------------

app.get("/api/demo-data", (req, res) => {
  const customers = db.prepare("SELECT * FROM customers ORDER BY id").all();
  const visits = db
    .prepare("SELECT * FROM visits ORDER BY id")
    .all()
    .map(mapVisit);

  res.json({
    customers,
    visits,
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
