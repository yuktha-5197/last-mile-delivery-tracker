const express = require("express");

const {
    createZone,
    getZones,
    getZoneById,
    updateZone,
    deleteZone,
} = require("../controllers/zoneController");

const {
    authenticateToken,
    authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// All zone endpoints require authentication
router.use(authenticateToken);

// Any logged-in user can view zones
router.get("/", getZones);
router.get("/:id", getZoneById);

// Only ADMIN can modify zones
router.post("/", authorizeRoles("ADMIN"), createZone);
router.put("/:id", authorizeRoles("ADMIN"), updateZone);
router.delete("/:id", authorizeRoles("ADMIN"), deleteZone);

module.exports = router;