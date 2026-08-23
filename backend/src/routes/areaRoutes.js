const express = require("express");

const {
    createArea,
    getAreas,
    getAreaById,
    updateArea,
    deleteArea,
} = require("../controllers/areaController");

const {
    authenticateToken,
    authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authenticateToken);

router.get("/", getAreas);
router.get("/:id", getAreaById);

router.post("/", authorizeRoles("ADMIN"), createArea);
router.put("/:id", authorizeRoles("ADMIN"), updateArea);
router.delete("/:id", authorizeRoles("ADMIN"), deleteArea);

module.exports = router;