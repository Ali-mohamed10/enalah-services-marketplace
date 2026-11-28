const express = require("express");
const cors = require("cors");
require("dotenv").config();

const paymentRoutes = require("./routes/paymentRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

// 1. Manual CORS Middleware - MUST BE FIRST
// هذا يضمن أننا نرسل headers صحيحة دائماً ونرد على OPTIONS بـ 200
app.use((req, res, next) => {
  const origin = req.headers.origin;

  const allowedOrigins = [
    process.env.FRONTEND_URL,
    "https://enalink.sa",
    "https://www.enalink.sa",
    "https://marketplace-be0c5.firebaseapp.com",
    "https://marketplace-be0c5.web.app",
    "http://localhost:3000",
    "http://localhost:5173",
  ].filter(Boolean);

  if (origin && allowedOrigins.includes(origin)) {
    res.header("Access-Control-Allow-Origin", origin);
    res.header("Access-Control-Allow-Credentials", "true");
  }

  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );

  // Handle preflight immediately
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  next();
});

// 2. Standard Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ملاحظة: قمنا بإزالة cors() package middleware لأننا قمنا بمعالجته يدوياً بالأعلى
// هذا يمنع أي تعارض أو double headers

// Routes
app.use("/api", paymentRoutes);

app.get("/", (req, res) => {
  res.send("Marketplace Payment Backend is running");
});

// For local development
if (process.env.NODE_ENV !== "production") {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

// Export for Vercel serverless
module.exports = app;
