const pool = require("../config/database");

// CREATE AREA
const createArea = async (req, res) => {
    try {
        const { name, zoneId } = req.body;

        if (!name || !name.trim() || !zoneId) {
            return res.status(400).json({
                success: false,
                message: "Area name and zoneId are required",
            });
        }

        const zone = await pool.query(
            "SELECT id FROM zones WHERE id = $1",
            [zoneId]
        );

        if (zone.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Zone not found",
            });
        }

        const existingArea = await pool.query(
            `SELECT id
             FROM areas
             WHERE LOWER(name) = LOWER($1)
             AND zone_id = $2`,
            [name.trim(), zoneId]
        );

        if (existingArea.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Area already exists in this zone",
            });
        }

        const result = await pool.query(
            `INSERT INTO areas (name, zone_id)
             VALUES ($1, $2)
             RETURNING *`,
            [name.trim(), zoneId]
        );

        res.status(201).json({
            success: true,
            message: "Area created successfully",
            area: result.rows[0],
        });
    } catch (error) {
        console.error("Create area error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create area",
        });
    }
};

// GET ALL AREAS
const getAreas = async (req, res) => {
    try {
        const { zoneId } = req.query;

        let query = `
            SELECT
                a.id,
                a.name,
                a.zone_id,
                z.name AS zone_name,
                a.created_at,
                a.updated_at
            FROM areas a
            JOIN zones z ON z.id = a.zone_id
        `;

        const values = [];

        if (zoneId) {
            query += " WHERE a.zone_id = $1";
            values.push(zoneId);
        }

        query += " ORDER BY z.name ASC, a.name ASC";

        const result = await pool.query(query, values);

        res.json({
            success: true,
            count: result.rows.length,
            areas: result.rows,
        });
    } catch (error) {
        console.error("Get areas error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve areas",
        });
    }
};

// GET ONE AREA
const getAreaById = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `SELECT
                a.id,
                a.name,
                a.zone_id,
                z.name AS zone_name,
                a.created_at,
                a.updated_at
             FROM areas a
             JOIN zones z ON z.id = a.zone_id
             WHERE a.id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Area not found",
            });
        }

        res.json({
            success: true,
            area: result.rows[0],
        });
    } catch (error) {
        console.error("Get area error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve area",
        });
    }
};

// UPDATE AREA
const updateArea = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, zoneId } = req.body;

        if (!name || !name.trim() || !zoneId) {
            return res.status(400).json({
                success: false,
                message: "Area name and zoneId are required",
            });
        }

        const zone = await pool.query(
            "SELECT id FROM zones WHERE id = $1",
            [zoneId]
        );

        if (zone.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Zone not found",
            });
        }

        const duplicate = await pool.query(
            `SELECT id
             FROM areas
             WHERE LOWER(name) = LOWER($1)
             AND zone_id = $2
             AND id <> $3`,
            [name.trim(), zoneId, id]
        );

        if (duplicate.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Another area with this name already exists in this zone",
            });
        }

        const result = await pool.query(
            `UPDATE areas
             SET name = $1,
                 zone_id = $2,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $3
             RETURNING *`,
            [name.trim(), zoneId, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Area not found",
            });
        }

        res.json({
            success: true,
            message: "Area updated successfully",
            area: result.rows[0],
        });
    } catch (error) {
        console.error("Update area error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update area",
        });
    }
};

// DELETE AREA
const deleteArea = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `DELETE FROM areas
             WHERE id = $1
             RETURNING id, name`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Area not found",
            });
        }

        res.json({
            success: true,
            message: "Area deleted successfully",
            area: result.rows[0],
        });
    } catch (error) {
        console.error("Delete area error:", error);

        if (error.code === "23503") {
            return res.status(409).json({
                success: false,
                message:
                    "Area cannot be deleted because it is being used by an order",
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to delete area",
        });
    }
};

module.exports = {
    createArea,
    getAreas,
    getAreaById,
    updateArea,
    deleteArea,
};