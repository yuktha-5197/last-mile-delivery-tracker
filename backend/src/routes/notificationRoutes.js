const express = require("express");

const {
    getMyNotifications,
} = require("../controllers/notificationController");

const {
    authenticateToken,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.get(
    "/me",
    authenticateToken,
    getMyNotifications
);

module.exports = router;