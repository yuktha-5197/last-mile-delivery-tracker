const express = require("express");

const {
    rescheduleOrder,
} = require("../controllers/rescheduleController");

const {
    authenticateToken,
    authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.patch(
    "/:orderId",
    authenticateToken,
    authorizeRoles("CUSTOMER", "ADMIN"),
    rescheduleOrder
);

module.exports = router;