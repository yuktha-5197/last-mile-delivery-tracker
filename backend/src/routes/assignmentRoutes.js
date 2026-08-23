const express = require("express");

const {
    manualAssignAgent,
    autoAssignAgent,
} = require("../controllers/assignmentController");

const {
    authenticateToken,
    authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.post(
    "/manual",
    authenticateToken,
    authorizeRoles("ADMIN"),
    manualAssignAgent
);

router.post(
    "/auto",
    authenticateToken,
    authorizeRoles("ADMIN"),
    autoAssignAgent
);

module.exports = router;