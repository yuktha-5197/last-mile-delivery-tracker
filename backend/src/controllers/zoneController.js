const pool = require("../config/database");

// CREATE ZONE
const createZone = async (req, res) => {
    try {
        const { name, description } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Zone name is required",
            });
        }

        const existingZone = await pool.query(
            "SELECT id FROM zones WHERE LOWER(name) = LOWER($1)",
            [name.trim()]
        );

        if (existingZone.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Zone already exists",
            });
        }

        const result = await pool.query(
            `INSERT INTO zones (name, description)
             VALUES ($1, $2)
             RETURNING *`,
            [name.trim(), description?.trim() || null]
        );

        res.status(201).json({
            success: true,
            message: "Zone created successfully",
            zone: result.rows[0],
        });
    } catch (error) {
        console.error("Create zone error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create zone",
        });
    }
};

// GET ALL ZONES
const getZones = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT *
             FROM zones
             ORDER BY name ASC`
        );

        res.json({
            success: true,
            count: result.rows.length,
            zones: result.rows,
        });
    } catch (error) {
        console.error("Get zones error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve zones",
        });
    }
};

// GET ONE ZONE
const getZoneById = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            "SELECT * FROM zones WHERE id = $1",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Zone not found",
            });
        }

        res.json({
            success: true,
            zone: result.rows[0],
        });
    } catch (error) {
        console.error("Get zone error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve zone",
        });
    }
};

// UPDATE ZONE
const updateZone = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Zone name is required",
            });
        }

        const duplicate = await pool.query(
            `SELECT id
             FROM zones
             WHERE LOWER(name) = LOWER($1)
             AND id <> $2`,
            [name.trim(), id]
        );

        if (duplicate.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Another zone with this name already exists",
            });
        }

        const result = await pool.query(
            `UPDATE zones
             SET name = $1,
                 description = $2,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $3
             RETURNING *`,
            [name.trim(), description?.trim() || null, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Zone not found",
            });
        }

        res.json({
            success: true,
            message: "Zone updated successfully",
            zone: result.rows[0],
        });
    } catch (error) {
        console.error("Update zone error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update zone",
        });
    }
};

// DELETE ZONE
const deleteZone = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `DELETE FROM zones
             WHERE id = $1
             RETURNING id, name`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Zone not found",
            });
        }

        res.json({
            success: true,
            message: "Zone deleted successfully",
            zone: result.rows[0],
        });
    } catch (error) {
        console.error("Delete zone error:", error);

        // PostgreSQL foreign-key violation
        if (error.code === "23503") {
            return res.status(409).json({
                success: false,
                message:
                    "Zone cannot be deleted because it is being used by another record",
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to delete zone",
        });
    }
};

module.exports = {
    createZone,
    getZones,
    getZoneById,
    updateZone,
    deleteZone,
};