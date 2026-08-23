const express = require("express");

const {
    register,
    login,
} = require("../controllers/authController");

const {
    authenticateToken,
    authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);

router.get("/me", authenticateToken, async (req, res) => {
    res.json({
        success: true,
        message: "Authentication successful",
        user: req.user,
    });
});
router.get(
    "/admin-test",
    authenticateToken,
    authorizeRoles("ADMIN"),
    (req, res) => {
        res.json({
            success: true,
            message: "Welcome Admin",
            user: req.user,
        });
    }
);

module.exports = router;