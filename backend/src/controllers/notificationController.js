const {
    getUserNotifications,
} = require("../services/notificationService");

const getMyNotifications = async (req, res) => {
    try {
        const notifications =
            await getUserNotifications(req.user.userId);

        res.json({
            success: true,
            count: notifications.length,
            notifications,
        });
    } catch (error) {
        console.error("Get notifications error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve notifications",
        });
    }
};

module.exports = {
    getMyNotifications,
};