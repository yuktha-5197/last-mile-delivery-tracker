const pool = require("../config/database");

const rescheduleOrder = async (req, res) => {
    const client = await pool.connect();

    try {
        const { orderId } = req.params;
        const { newDate, reason } = req.body;

        if (!newDate) {
            return res.status(400).json({
                success: false,
                message: "newDate is required",
            });
        }

        await client.query("BEGIN");

        const orderResult = await client.query(
            `SELECT
                id,
                customer_id,
                status,
                scheduled_delivery_date
             FROM orders
             WHERE id = $1
             FOR UPDATE`,
            [orderId]
        );

        if (orderResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        const order = orderResult.rows[0];

        if (
            req.user.role === "CUSTOMER" &&
            order.customer_id !== req.user.userId
        ) {
            await client.query("ROLLBACK");

            return res.status(403).json({
                success: false,
                message: "You cannot reschedule this order",
            });
        }

        if (order.status !== "FAILED") {
            await client.query("ROLLBACK");

            return res.status(409).json({
                success: false,
                message: "Only FAILED orders can be rescheduled",
            });
        }

        await client.query(
            `INSERT INTO reschedules
                (
                    order_id,
                    old_date,
                    new_date,
                    reason,
                    created_by
                )
             VALUES ($1, $2, $3, $4, $5)`,
            [
                orderId,
                order.scheduled_delivery_date,
                newDate,
                reason || null,
                req.user.userId,
            ]
        );

        const updatedOrderResult = await client.query(
            `UPDATE orders
             SET
                scheduled_delivery_date = $1,
                status = 'RESCHEDULED',
                updated_at = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING *`,
            [newDate, orderId]
        );

        await client.query(
            `INSERT INTO tracking_history
                (order_id, status, actor_id, remarks)
             VALUES ($1, 'RESCHEDULED', $2, $3)`,
            [
                orderId,
                req.user.userId,
                reason || "Delivery rescheduled",
            ]
        );
        await client.query(
    `INSERT INTO notifications
        (order_id, user_id, type, message, status)
     VALUES ($1, $2, 'DELIVERY_RESCHEDULED', $3, 'PENDING')`,
    [
        orderId,
        order.customer_id,
        `Delivery rescheduled to ${newDate}`,
    ]
);
        await client.query("COMMIT");

        res.json({
            success: true,

            message: "Order rescheduled successfully",
            order: updatedOrderResult.rows[0],
        });
    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Reschedule order error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to reschedule order",
        });
    } finally {
        client.release();
    }
};

module.exports = {
    rescheduleOrder,
};