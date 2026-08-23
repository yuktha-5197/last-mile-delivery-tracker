const express = require("express");

const {
    upsertRateCard,
    getRateCards,
    deleteRateCard,
    upsertCodSetting,
    getCodSettings,
} = require("../controllers/rateController");

const {
    authenticateToken,
    authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authenticateToken);

router.get("/cards", getRateCards);
router.get("/cod", getCodSettings);

router.post("/cards", authorizeRoles("ADMIN"), upsertRateCard);
router.delete("/cards/:id", authorizeRoles("ADMIN"), deleteRateCard);

router.post("/cod", authorizeRoles("ADMIN"), upsertCodSetting);

module.exports = router;