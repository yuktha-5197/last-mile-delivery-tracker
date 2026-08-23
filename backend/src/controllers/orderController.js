const pool = require("../config/database");
const { calculatePrice } = require("../services/pricingService");

// CREATE ORDER
const createOrder = async (req, res) => {
    const client = await pool.connect();

    try {
        const {
            customerId,
            pickupAddress,
            pickupAreaId,
            dropAddress,
            dropAreaId,
            length,
            breadth,
            height,
            actualWeight,
            orderType,
            paymentType,
            scheduledDeliveryDate,
        } = req.body;

        if (
            !pickupAddress ||
            !pickupAreaId ||
            !dropAddress ||
            !dropAreaId ||
            length === undefined ||
            breadth === undefined ||
            height === undefined ||
            actualWeight === undefined ||
            !orderType ||
            !paymentType
        ) {
            return res.status(400).json({
                success: false,
                message: "All required order fields must be provided",
            });
        }

        // CUSTOMER creates order for themselves.
        // ADMIN may create an order on behalf of a customer.
        let finalCustomerId = req.user.userId;

        if (req.user.role === "ADMIN") {
            if (!customerId) {
                return res.status(400).json({
                    success: false,
                    message:
                        "customerId is required when an admin creates an order",
                });
            }

            finalCustomerId = customerId;
        }

        const customerResult = await pool.query(
            `SELECT id, role
             FROM users
             WHERE id = $1`,
            [finalCustomerId]
        );

        if (customerResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Customer not found",
            });
        }

        if (customerResult.rows[0].role !== "CUSTOMER") {
            return res.status(400).json({
                success: false,
                message: "Order must belong to a CUSTOMER account",
            });
        }

        // Always recalculate price on the backend.
        // Never trust a price supplied by the frontend.
        const quote = await calculatePrice({
            pickupAreaId,
            dropAreaId,
            length,
            breadth,
            height,
            actualWeight,
            orderType,
            paymentType,
        });

        await client.query("BEGIN");

        const orderResult = await client.query(
            `INSERT INTO orders (
                customer_id,
                pickup_address,
                pickup_area_id,
                drop_address,
                drop_area_id,
                length,
                breadth,
                height,
                actual_weight,
                volumetric_weight,
                billable_weight,
                order_type,
                payment_type,
                base_charge,
                cod_surcharge,
                total_charge,
                status,
                scheduled_delivery_date
            )
            VALUES (
                $1, $2, $3, $4, $5,
                $6, $7, $8, $9, $10,
                $11, $12, $13, $14, $15,
                $16, 'CREATED', COALESCE($17, CURRENT_DATE)
            )
            RETURNING *`,
            [
                finalCustomerId,
                pickupAddress.trim(),
                pickupAreaId,
                dropAddress.trim(),
                dropAreaId,
                Number(length),
                Number(breadth),
                Number(height),
                quote.actualWeight,
                quote.volumetricWeight,
                quote.billableWeight,
                quote.orderType,
                quote.paymentType,
                quote.baseCharge,
                quote.codSurcharge,
                quote.totalCharge,
                scheduledDeliveryDate || null,
            ]
        );

        const order = orderResult.rows[0];

        // First immutable tracking entry
        await client.query(
            `INSERT INTO tracking_history
                (order_id, status, actor_id, remarks)
             VALUES ($1, 'CREATED', $2, $3)`,
            [
                order.id,
                req.user.userId,
                req.user.role === "ADMIN"
                    ? "Order created by admin"
                    : "Order created by customer",
            ]
        );

        await client.query("COMMIT");

        res.status(201).json({
            success: true,
            message: "Order created successfully",
            order,
        });
    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Create order error:", error);

        const errorMap = {
            INVALID_PACKAGE_VALUES:
                "Package dimensions and weight must be greater than zero",
            INVALID_ORDER_TYPE:
                "Order type must be B2B or B2C",
            INVALID_PAYMENT_TYPE:
                "Payment type must be PREPAID or COD",
            AREA_NOT_FOUND:
                "Pickup or drop area was not found",
            RATE_CARD_NOT_FOUND:
                "No rate card is configured for this route and order type",
            COD_SETTING_NOT_FOUND:
                "COD surcharge is not configured for this order type",
        };

        if (errorMap[error.message]) {
            return res.status(400).json({
                success: false,
                message: errorMap[error.message],
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to create order",
        });
    } finally {
        client.release();
    }
};

// CUSTOMER: OWN ORDERS
// ADMIN: ALL ORDERS
const getOrders = async (req, res) => {
    try {
        let query = `
            SELECT
                o.id,
                o.customer_id,
                u.name AS customer_name,
                o.pickup_address,
                pa.name AS pickup_area,
                pz.name AS pickup_zone,
                o.drop_address,
                da.name AS drop_area,
                dz.name AS drop_zone,
                o.actual_weight,
                o.volumetric_weight,
                o.billable_weight,
                o.order_type,
                o.payment_type,
                o.base_charge,
                o.cod_surcharge,
                o.total_charge,
                o.status,
                o.scheduled_delivery_date,
                o.created_at,
                o.updated_at
            FROM orders o
            JOIN users u ON u.id = o.customer_id
            JOIN areas pa ON pa.id = o.pickup_area_id
            JOIN zones pz ON pz.id = pa.zone_id
            JOIN areas da ON da.id = o.drop_area_id
            JOIN zones dz ON dz.id = da.zone_id
        `;

        const values = [];

        if (req.user.role === "CUSTOMER") {
            query += " WHERE o.customer_id = $1";
            values.push(req.user.userId);
        }

        query += " ORDER BY o.created_at DESC";

        const result = await pool.query(query, values);

        res.json({
            success: true,
            count: result.rows.length,
            orders: result.rows,
        });
    } catch (error) {
        console.error("Get orders error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve orders",
        });
    }
};

// GET ONE ORDER
const getOrderById = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `SELECT
                o.*,
                u.name AS customer_name,
                u.email AS customer_email,
                pa.name AS pickup_area,
                pz.name AS pickup_zone,
                da.name AS drop_area,
                dz.name AS drop_zone
             FROM orders o
             JOIN users u ON u.id = o.customer_id
             JOIN areas pa ON pa.id = o.pickup_area_id
             JOIN zones pz ON pz.id = pa.zone_id
             JOIN areas da ON da.id = o.drop_area_id
             JOIN zones dz ON dz.id = da.zone_id
             WHERE o.id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        const order = result.rows[0];

        if (
            req.user.role === "CUSTOMER" &&
            order.customer_id !== req.user.userId
        ) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to view this order",
            });
        }

        res.json({
            success: true,
            order,
        });
    } catch (error) {
        console.error("Get order error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve order",
        });
    }
};
// GET ORDER TRACKING HISTORY
const getOrderTracking = async (req, res) => {
    try {
        const { id } = req.params;

        const orderResult = await pool.query(
            `SELECT id, customer_id
             FROM orders
             WHERE id = $1`,
            [id]
        );

        if (orderResult.rows.length === 0) {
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
            return res.status(403).json({
                success: false,
                message: "You do not have permission to view this tracking history",
            });
        }

        const result = await pool.query(
            `SELECT
                th.id,
                th.status,
                th.remarks,
                th.created_at,
                u.name AS actor_name,
                u.role AS actor_role
             FROM tracking_history th
             LEFT JOIN users u ON u.id = th.actor_id
             WHERE th.order_id = $1
             ORDER BY th.created_at ASC`,
            [id]
        );

        res.json({
            success: true,
            count: result.rows.length,
            tracking: result.rows,
        });
    } catch (error) {
        console.error("Get tracking history error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve tracking history",
        });
    }
};
module.exports = {
    createOrder,
    getOrders,
    getOrderById,
    getOrderTracking,
};