const express = require("express");
const router = express.Router();
const paymentController = require("../controllers/paymentController");

// OPTIONS handlers for CORS preflight
router.options("/create-payment", (req, res) => {
  res.status(200).end();
});

router.options("/paytabs-callback", (req, res) => {
  res.status(200).end();
});

router.options("/confirm-delivery", (req, res) => {
  res.status(200).end();
});

// POST routes
router.post("/create-payment", paymentController.createPayment);
router.post("/paytabs-callback", paymentController.handleCallback);
router.post("/confirm-delivery", paymentController.confirmDelivery);

module.exports = router;
