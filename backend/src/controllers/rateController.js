const pool = require("../config/database");

// CREATE OR UPDATE RATE CARD
const upsertRateCard = async (req, res) => {
    try {
        const { orderType, fromZoneId, toZoneId, ratePerKg } = req.body;

        if (!orderType || !fromZoneId || !toZoneId || ratePerKg === undefined) {
            return res.status(400).json({
                success: false,
                message:
                    "orderType, fromZoneId, toZoneId and ratePerKg are required",
            });
        }

        const normalizedOrderType = orderType.toUpperCase();

        if (!["B2B", "B2C"].includes(normalizedOrderType)) {
            return res.status(400).json({
                success: false,
                message: "orderType must be B2B or B2C",
            });
        }

        const numericRate = Number(ratePerKg);

        if (Number.isNaN(numericRate) || numericRate < 0) {
            return res.status(400).json({
                success: false,
                message: "ratePerKg must be a non-negative number",
            });
        }

        const zones = await pool.query(
            `SELECT id
             FROM zones
             WHERE id = ANY($1::uuid[])`,
            [[fromZoneId, toZoneId]]
        );

        if (zones.rows.length !== new Set([fromZoneId, toZoneId]).size) {
            return res.status(404).json({
                success: false,
                message: "One or both zones do not exist",
            });
        }

        const result = await pool.query(
            `INSERT INTO rate_cards
                (order_type, from_zone_id, to_zone_id, rate_per_kg)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (order_type, from_zone_id, to_zone_id)
             DO UPDATE SET
                rate_per_kg = EXCLUDED.rate_per_kg,
                updated_at = CURRENT_TIMESTAMP
             RETURNING *`,
            [
                normalizedOrderType,
                fromZoneId,
                toZoneId,
                numericRate,
            ]
        );

        res.json({
            success: true,
            message: "Rate card saved successfully",
            rateCard: result.rows[0],
        });
    } catch (error) {
        console.error("Save rate card error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to save rate card",
        });
    }
};

// GET RATE CARDS
const getRateCards = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                rc.id,
                rc.order_type,
                rc.from_zone_id,
                fz.name AS from_zone_name,
                rc.to_zone_id,
                tz.name AS to_zone_name,
                rc.rate_per_kg,
                rc.created_at,
                rc.updated_at
            FROM rate_cards rc
            JOIN zones fz ON fz.id = rc.from_zone_id
            JOIN zones tz ON tz.id = rc.to_zone_id
            ORDER BY rc.order_type, fz.name, tz.name
        `);

        res.json({
            success: true,
            count: result.rows.length,
            rateCards: result.rows,
        });
    } catch (error) {
        console.error("Get rate cards error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve rate cards",
        });
    }
};

// DELETE RATE CARD
const deleteRateCard = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `DELETE FROM rate_cards
             WHERE id = $1
             RETURNING *`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Rate card not found",
            });
        }

        res.json({
            success: true,
            message: "Rate card deleted successfully",
        });
    } catch (error) {
        console.error("Delete rate card error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to delete rate card",
        });
    }
};

// CREATE OR UPDATE COD SETTING
const upsertCodSetting = async (req, res) => {
    try {
        const { orderType, surcharge } = req.body;

        if (!orderType || surcharge === undefined) {
            return res.status(400).json({
                success: false,
                message: "orderType and surcharge are required",
            });
        }

        const normalizedOrderType = orderType.toUpperCase();

        if (!["B2B", "B2C"].includes(normalizedOrderType)) {
            return res.status(400).json({
                success: false,
                message: "orderType must be B2B or B2C",
            });
        }

        const numericSurcharge = Number(surcharge);

        if (Number.isNaN(numericSurcharge) || numericSurcharge < 0) {
            return res.status(400).json({
                success: false,
                message: "surcharge must be a non-negative number",
            });
        }

        const result = await pool.query(
            `INSERT INTO cod_settings (order_type, surcharge)
             VALUES ($1, $2)
             ON CONFLICT (order_type)
             DO UPDATE SET
                surcharge = EXCLUDED.surcharge,
                updated_at = CURRENT_TIMESTAMP
             RETURNING *`,
            [normalizedOrderType, numericSurcharge]
        );

        res.json({
            success: true,
            message: "COD setting saved successfully",
            codSetting: result.rows[0],
        });
    } catch (error) {
        console.error("Save COD setting error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to save COD setting",
        });
    }
};

// GET COD SETTINGS
const getCodSettings = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT *
             FROM cod_settings
             ORDER BY order_type`
        );

        res.json({
            success: true,
            count: result.rows.length,
            codSettings: result.rows,
        });
    } catch (error) {
        console.error("Get COD settings error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve COD settings",
        });
    }
};

module.exports = {
    upsertRateCard,
    getRateCards,
    deleteRateCard,
    upsertCodSetting,
    getCodSettings,
};