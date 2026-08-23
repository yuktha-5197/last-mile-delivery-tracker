const bcrypt = require("bcryptjs");
const pool = require("../config/database");

// CREATE DELIVERY AGENT
const createAgent = async (req, res) => {
    const client = await pool.connect();

    try {
        const {
            name,
            email,
            password,
            phone,
            currentLatitude,
            currentLongitude,
        } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await pool.query(
            "SELECT id FROM users WHERE email = $1",
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "User with this email already exists",
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        await client.query("BEGIN");

        const userResult = await client.query(
            `INSERT INTO users
                (name, email, password_hash, phone, role)
             VALUES ($1, $2, $3, $4, 'AGENT')
             RETURNING id, name, email, phone, role`,
            [
                name.trim(),
                normalizedEmail,
                passwordHash,
                phone || null,
            ]
        );

        const user = userResult.rows[0];

        const agentResult = await client.query(
            `INSERT INTO delivery_agents
                (
                    user_id,
                    current_latitude,
                    current_longitude,
                    is_available
                )
             VALUES ($1, $2, $3, TRUE)
             RETURNING *`,
            [
                user.id,
                currentLatitude ?? null,
                currentLongitude ?? null,
            ]
        );

        await client.query("COMMIT");

        res.status(201).json({
            success: true,
            message: "Delivery agent created successfully",
            agent: {
                ...agentResult.rows[0],
                user,
            },
        });
    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Create agent error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create delivery agent",
        });
    } finally {
        client.release();
    }
};


// GET ALL AGENTS
const getAgents = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                da.id AS agent_id,
                u.id AS user_id,
                u.name,
                u.email,
                u.phone,
                da.current_latitude,
                da.current_longitude,
                da.is_available
            FROM delivery_agents da
            JOIN users u ON u.id = da.user_id
            ORDER BY u.name ASC
        `);

        res.json({
            success: true,
            count: result.rows.length,
            agents: result.rows,
        });
    } catch (error) {
        console.error("Get agents error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve agents",
        });
    }
};


// UPDATE AGENT LOCATION / AVAILABILITY
const updateAgent = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            currentLatitude,
            currentLongitude,
            isAvailable,
        } = req.body;

        const result = await pool.query(
            `UPDATE delivery_agents
             SET
                current_latitude = COALESCE($1, current_latitude),
                current_longitude = COALESCE($2, current_longitude),
                is_available = COALESCE($3, is_available),
                updated_at = CURRENT_TIMESTAMP
             WHERE id = $4
             RETURNING *`,
            [
                currentLatitude ?? null,
                currentLongitude ?? null,
                isAvailable ?? null,
                id,
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Delivery agent not found",
            });
        }

        res.json({
            success: true,
            message: "Delivery agent updated successfully",
            agent: result.rows[0],
        });
    } catch (error) {
        console.error("Update agent error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update delivery agent",
        });
    }
};


// GET ORDERS ASSIGNED TO LOGGED-IN AGENT
const getMyAssignedOrders = async (req, res) => {
    try {
        const agentResult = await pool.query(
            `SELECT id
             FROM delivery_agents
             WHERE user_id = $1`,
            [req.user.userId]
        );

        if (agentResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Delivery agent profile not found",
            });
        }

        const agentId = agentResult.rows[0].id;

        const result = await pool.query(
            `SELECT
                o.id,
                o.pickup_address,
                pa.name AS pickup_area,
                o.drop_address,
                da.name AS drop_area,
                o.status,
                o.scheduled_delivery_date,
                o.total_charge,
                oa.assigned_at
             FROM order_assignments oa
             JOIN orders o ON o.id = oa.order_id
             JOIN areas pa ON pa.id = o.pickup_area_id
             JOIN areas da ON da.id = o.drop_area_id
             WHERE oa.agent_id = $1
               AND oa.is_active = TRUE
             ORDER BY oa.assigned_at DESC`,
            [agentId]
        );

        res.json({
            success: true,
            count: result.rows.length,
            orders: result.rows,
        });
    } catch (error) {
        console.error("Get agent orders error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve assigned orders",
        });
    }
};


// UPDATE DELIVERY STATUS
const updateOrderStatus = async (req, res) => {
    const client = await pool.connect();

    try {
        const { orderId } = req.params;
        const { status, remarks } = req.body;

        const allowedStatuses = [
            "PICKED_UP",
            "IN_TRANSIT",
            "OUT_FOR_DELIVERY",
            "DELIVERED",
            "FAILED",
        ];

        const normalizedStatus = status?.toUpperCase();

        if (!allowedStatuses.includes(normalizedStatus)) {
            return res.status(400).json({
                success: false,
                message:
                    "Status must be PICKED_UP, IN_TRANSIT, OUT_FOR_DELIVERY, DELIVERED or FAILED",
            });
        }

        await client.query("BEGIN");

        // Find logged-in agent
        const agentResult = await client.query(
            `SELECT id
             FROM delivery_agents
             WHERE user_id = $1`,
            [req.user.userId]
        );

        if (agentResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Delivery agent profile not found",
            });
        }

        const agentId = agentResult.rows[0].id;

        // Verify the order is assigned to this agent
        const assignmentResult = await client.query(
            `SELECT id
             FROM order_assignments
             WHERE order_id = $1
               AND agent_id = $2
               AND is_active = TRUE`,
            [orderId, agentId]
        );

        if (assignmentResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(403).json({
                success: false,
                message: "This order is not assigned to you",
            });
        }
// Get current order status
const currentOrderResult = await client.query(
    `SELECT status
     FROM orders
     WHERE id = $1
     FOR UPDATE`,
    [orderId]
);

if (currentOrderResult.rows.length === 0) {
    await client.query("ROLLBACK");

    return res.status(404).json({
        success: false,
        message: "Order not found",
    });
}

const currentStatus = currentOrderResult.rows[0].status;

// Valid delivery lifecycle transitions
const validTransitions = {
    ASSIGNED: ["PICKED_UP", "FAILED"],
    PICKED_UP: ["IN_TRANSIT", "FAILED"],
    IN_TRANSIT: ["OUT_FOR_DELIVERY", "FAILED"],
    OUT_FOR_DELIVERY: ["DELIVERED", "FAILED"],
};

const allowedNextStatuses = validTransitions[currentStatus] || [];

if (!allowedNextStatuses.includes(normalizedStatus)) {
    await client.query("ROLLBACK");

    return res.status(409).json({
        success: false,
        message: `Invalid status transition from ${currentStatus} to ${normalizedStatus}`,
    });
}
        // Update order status
        const orderResult = await client.query(
            `UPDATE orders
             SET status = $1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING *`,
            [normalizedStatus, orderId]
        );

        if (orderResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        const order = orderResult.rows[0];

        // Add immutable tracking history record
        await client.query(
            `INSERT INTO tracking_history
                (order_id, status, actor_id, remarks)
             VALUES ($1, $2, $3, $4)`,
            [
                orderId,
                normalizedStatus,
                req.user.userId,
                remarks || null,
            ]
        );

        // Create notification when delivery fails
        if (normalizedStatus === "FAILED") {
            await client.query(
                `INSERT INTO notifications
                    (order_id, user_id, type, message, status)
                 VALUES ($1, $2, 'DELIVERY_FAILED', $3, 'PENDING')`,
                [
                    orderId,
                    order.customer_id,
                    "Delivery attempt failed. Please reschedule your delivery.",
                ]
            );
        }

        // If delivery finishes or fails,
        // close assignment and make agent available again
        if (
            normalizedStatus === "DELIVERED" ||
            normalizedStatus === "FAILED"
        ) {
            await client.query(
                `UPDATE order_assignments
                 SET is_active = FALSE
                 WHERE order_id = $1
                   AND agent_id = $2
                   AND is_active = TRUE`,
                [orderId, agentId]
            );

            await client.query(
                `UPDATE delivery_agents
                 SET is_available = TRUE,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $1`,
                [agentId]
            );
        }

        await client.query("COMMIT");

        res.json({
            success: true,
            message: "Order status updated successfully",
            order,
        });
    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Update delivery status error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update delivery status",
        });
    } finally {
        client.release();
    }
};


module.exports = {
    createAgent,
    getAgents,
    updateAgent,
    getMyAssignedOrders,
    updateOrderStatus,
};