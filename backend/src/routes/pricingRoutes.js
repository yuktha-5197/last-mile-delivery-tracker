const express = require("express");

const {
    getPriceQuote,
} = require("../controllers/pricingController");

const {
    authenticateToken,
    authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.post(
    "/quote",
    authenticateToken,
    authorizeRoles("CUSTOMER", "ADMIN"),
    getPriceQuote
);

module.exports = router;