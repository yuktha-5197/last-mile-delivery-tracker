const express = require("express");

const {
    createAgent,
    getAgents,
    updateAgent,
    getMyAssignedOrders,
    updateOrderStatus,
} = require("../controllers/agentController");

const {
    authenticateToken,
    authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authenticateToken);

// ADMIN routes
router.get(
    "/",
    authorizeRoles("ADMIN"),
    getAgents
);

router.post(
    "/",
    authorizeRoles("ADMIN"),
    createAgent
);

router.put(
    "/:id",
    authorizeRoles("ADMIN"),
    updateAgent
);

// AGENT routes
router.get(
    "/me/orders",
    authorizeRoles("AGENT"),
    getMyAssignedOrders
);

router.patch(
    "/orders/:orderId/status",
    authorizeRoles("AGENT"),
    updateOrderStatus
);

module.exports = router;