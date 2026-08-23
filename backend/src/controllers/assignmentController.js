const pool = require("../config/database");

// MANUAL ASSIGNMENT
const manualAssignAgent = async (req, res) => {
    const client = await pool.connect();

    try {
        const { orderId, agentId } = req.body;

        if (!orderId || !agentId) {
            return res.status(400).json({
                success: false,
                message: "orderId and agentId are required",
            });
        }

        await client.query("BEGIN");

        const orderResult = await client.query(
            `SELECT id, status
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

        const agentResult = await client.query(
            `SELECT id, is_available
             FROM delivery_agents
             WHERE id = $1
             FOR UPDATE`,
            [agentId]
        );

        if (agentResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                success: false,
                message: "Delivery agent not found",
            });
        }

        if (!agentResult.rows[0].is_available) {
            await client.query("ROLLBACK");
            return res.status(409).json({
                success: false,
                message: "Delivery agent is not available",
            });
        }

        await client.query(
            `UPDATE order_assignments
             SET is_active = FALSE
             WHERE order_id = $1
             AND is_active = TRUE`,
            [orderId]
        );

        const assignmentResult = await client.query(
            `INSERT INTO order_assignments
                (order_id, agent_id, assigned_by, is_active)
             VALUES ($1, $2, $3, TRUE)
             RETURNING *`,
            [orderId, agentId, req.user.userId]
        );

        await client.query(
            `UPDATE delivery_agents
             SET is_available = FALSE,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [agentId]
        );

        await client.query(
            `UPDATE orders
             SET status = 'ASSIGNED',
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [orderId]
        );

        await client.query(
            `INSERT INTO tracking_history
                (order_id, status, actor_id, remarks)
             VALUES ($1, 'ASSIGNED', $2, 'Agent assigned manually by admin')`,
            [orderId, req.user.userId]
        );

        await client.query("COMMIT");

        res.json({
            success: true,
            message: "Agent assigned successfully",
            assignment: assignmentResult.rows[0],
        });
    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Manual assignment error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to assign agent",
        });
    } finally {
        client.release();
    }
};

// AUTO ASSIGN NEAREST AVAILABLE AGENT
const autoAssignAgent = async (req, res) => {
    const client = await pool.connect();

    try {
        const { orderId } = req.body;

        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: "orderId is required",
            });
        }

        await client.query("BEGIN");

        const orderResult = await client.query(
            `SELECT
                o.id,
                o.status,
                a.latitude AS pickup_latitude,
                a.longitude AS pickup_longitude
             FROM orders o
             JOIN areas a ON a.id = o.pickup_area_id
             WHERE o.id = $1
             FOR UPDATE OF o`,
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
            order.pickup_latitude === null ||
            order.pickup_longitude === null
        ) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                success: false,
                message: "Pickup area does not have coordinates",
            });
        }

        if (!["CREATED", "RESCHEDULED"].includes(order.status)) {
    await client.query("ROLLBACK");

    return res.status(409).json({
        success: false,
        message: "Only CREATED or RESCHEDULED orders can be auto-assigned",
    });
}

        const agentsResult = await client.query(
            `SELECT
                da.id,
                u.name,
                da.current_latitude,
                da.current_longitude,

                (
                    6371 * acos(
                        LEAST(
                            1,
                            GREATEST(
                                -1,
                                cos(radians($1::double precision))
                                * cos(radians(da.current_latitude::double precision))
                                * cos(
                                    radians(da.current_longitude::double precision)
                                    - radians($2::double precision)
                                )
                                + sin(radians($1::double precision))
                                * sin(radians(da.current_latitude::double precision))
                            )
                        )
                    )
                ) AS distance_km

             FROM delivery_agents da
             JOIN users u ON u.id = da.user_id

             WHERE da.is_available = TRUE
               AND da.current_latitude IS NOT NULL
               AND da.current_longitude IS NOT NULL

             ORDER BY distance_km ASC
             LIMIT 1`,
            [
                Number(order.pickup_latitude),
                Number(order.pickup_longitude),
            ]
        );

        if (agentsResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(409).json({
                success: false,
                message: "No available delivery agents found",
            });
        }

        const agent = agentsResult.rows[0];

        const assignmentResult = await client.query(
            `INSERT INTO order_assignments
                (order_id, agent_id, assigned_by, is_active)
             VALUES ($1, $2, $3, TRUE)
             RETURNING *`,
            [
                orderId,
                agent.id,
                req.user.userId,
            ]
        );

        await client.query(
            `UPDATE delivery_agents
             SET is_available = FALSE,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [agent.id]
        );

        await client.query(
            `UPDATE orders
             SET status = 'ASSIGNED',
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [orderId]
        );

        await client.query(
            `INSERT INTO tracking_history
                (order_id, status, actor_id, remarks)
             VALUES (
                $1,
                'ASSIGNED',
                $2,
                'Nearest available agent auto-assigned by admin'
             )`,
            [
                orderId,
                req.user.userId,
            ]
        );

        await client.query("COMMIT");

        res.json({
            success: true,
            message: "Nearest available agent assigned successfully",
            assignedAgent: {
                id: agent.id,
                name: agent.name,
                distanceKm: Number(
                    Number(agent.distance_km).toFixed(2)
                ),
            },
            assignment: assignmentResult.rows[0],
        });
    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Auto assignment error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to auto-assign delivery agent",
        });
    } finally {
        client.release();
    }
};

module.exports = {
    manualAssignAgent,
    autoAssignAgent,
};