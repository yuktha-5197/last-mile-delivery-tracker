const pool = require("../config/database");

const createNotification = async ({
    orderId,
    userId,
    type,
    message,
}) => {
    const result = await pool.query(
        `INSERT INTO notifications
            (order_id, user_id, type, message, status)
         VALUES ($1, $2, $3, $4, 'PENDING')
         RETURNING *`,
        [orderId, userId, type, message]
    );

    return result.rows[0];
};

const getUserNotifications = async (userId) => {
    const result = await pool.query(
        `SELECT
            n.id,
            n.order_id,
            n.type,
            n.message,
            n.status,
            n.sent_at
         FROM notifications n
         WHERE n.user_id = $1
         ORDER BY n.id DESC`,
        [userId]
    );

    return result.rows;
};

module.exports = {
    createNotification,
    getUserNotifications,
};