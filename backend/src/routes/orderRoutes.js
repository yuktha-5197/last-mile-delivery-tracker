const express = require("express");

const {
    createOrder,
    getOrders,
    getOrderById,
    getOrderTracking,
} = require("../controllers/orderController");

const {
    authenticateToken,
    authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authenticateToken);

router.post(
    "/",
    authorizeRoles("CUSTOMER", "ADMIN"),
    createOrder
);

router.get(
    "/",
    authorizeRoles("CUSTOMER", "ADMIN"),
    getOrders
);
router.get(
    "/:id/tracking",
    authorizeRoles("CUSTOMER", "ADMIN"),
    getOrderTracking
);
router.get(
    "/:id",
    authorizeRoles("CUSTOMER", "ADMIN"),
    getOrderById
);

module.exports = router;