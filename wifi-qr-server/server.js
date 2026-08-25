const express = require("express");
const QRCode = require("qrcode");
const cors = require("cors");
const path = require("path");

const app = express();

const PORT = process.env.PORT || 3000;

// Demo database
const customers = [
  {
    id: 1,
    phoneNumber: "+963912345678",
    name: "Rajesh",
    loyaltyPoints: 120,
    createdAt: new Date().toISOString(),
  },
];
const visits = [];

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

    const qrCode = await QRCode.toDataURL(wifiData);

    res.json({
      success: true,
      wifiData,
      qrCode,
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

  let customer = customers.find(
    (item) => item.phoneNumber === phoneNumber
  );

  let isNewCustomer = false;

  if (!customer) {
    customer = {
      id: customers.length + 1,
      phoneNumber,
      name: "Guest",
      loyaltyPoints: 0,
      createdAt: new Date().toISOString(),
    };

    customers.push(customer);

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

  const visit = {
    id: visits.length + 1,
    customerId,
    restaurantId,
    createdAt: new Date().toISOString(),
    internetStatus: "BLOCKED",
  };

  visits.push(visit);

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

  const visit = visits.find(
    (item) => item.id === Number(visitId)
  );

  if (!visit) {
    return res.status(404).json({
      success: false,
      message: "Visit not found",
    });
  }

  visit.termsAccepted = true;
  visit.termsAcceptedAt = new Date().toISOString();

  res.json({
    success: true,
    message: "Terms accepted",
  });
});

// --------------------------------------------------
// STEP 6: AUTHORISE INTERNET
// SIMULATED FOR NOW
// --------------------------------------------------

app.post("/api/authorise-internet", (req, res) => {
  const { visitId } = req.body;

  const visit = visits.find(
    (item) => item.id === Number(visitId)
  );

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

  visit.internetStatus = "GRANTED";
  visit.internetGrantedAt = new Date().toISOString();

  res.json({
    success: true,
    message: "Internet access granted",
    visit,
  });
});

// --------------------------------------------------
// DEMO API: VIEW DATA
// --------------------------------------------------

app.get("/api/demo-data", (req, res) => {
  res.json({
    customers,
    visits,
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
