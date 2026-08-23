const pool = require("../config/database");

const calculatePrice = async ({
    pickupAreaId,
    dropAreaId,
    length,
    breadth,
    height,
    actualWeight,
    orderType,
    paymentType,
}) => {
    const numericLength = Number(length);
    const numericBreadth = Number(breadth);
    const numericHeight = Number(height);
    const numericActualWeight = Number(actualWeight);

    if (
        numericLength <= 0 ||
        numericBreadth <= 0 ||
        numericHeight <= 0 ||
        numericActualWeight <= 0
    ) {
        throw new Error("INVALID_PACKAGE_VALUES");
    }

    const normalizedOrderType = orderType?.toUpperCase();
    const normalizedPaymentType = paymentType?.toUpperCase();

    if (!["B2B", "B2C"].includes(normalizedOrderType)) {
        throw new Error("INVALID_ORDER_TYPE");
    }

    if (!["PREPAID", "COD"].includes(normalizedPaymentType)) {
        throw new Error("INVALID_PAYMENT_TYPE");
    }

    const areasResult = await pool.query(
        `SELECT
            a.id,
            a.zone_id,
            z.name AS zone_name
         FROM areas a
         JOIN zones z ON z.id = a.zone_id
         WHERE a.id = ANY($1::uuid[])`,
        [[pickupAreaId, dropAreaId]]
    );

    if (areasResult.rows.length !== new Set([pickupAreaId, dropAreaId]).size) {
        throw new Error("AREA_NOT_FOUND");
    }

    const pickupArea = areasResult.rows.find(
        (area) => area.id === pickupAreaId
    );

    const dropArea = areasResult.rows.find(
        (area) => area.id === dropAreaId
    );

    const rateResult = await pool.query(
        `SELECT rate_per_kg
         FROM rate_cards
         WHERE order_type = $1
           AND from_zone_id = $2
           AND to_zone_id = $3`,
        [
            normalizedOrderType,
            pickupArea.zone_id,
            dropArea.zone_id,
        ]
    );

    if (rateResult.rows.length === 0) {
        throw new Error("RATE_CARD_NOT_FOUND");
    }

    const ratePerKg = Number(rateResult.rows[0].rate_per_kg);

    const volumetricWeight =
        (numericLength * numericBreadth * numericHeight) / 5000;

    const billableWeight = Math.max(
        numericActualWeight,
        volumetricWeight
    );

    const baseCharge = billableWeight * ratePerKg;

    let codSurcharge = 0;

    if (normalizedPaymentType === "COD") {
        const codResult = await pool.query(
            `SELECT surcharge
             FROM cod_settings
             WHERE order_type = $1`,
            [normalizedOrderType]
        );

        if (codResult.rows.length === 0) {
            throw new Error("COD_SETTING_NOT_FOUND");
        }

        codSurcharge = Number(codResult.rows[0].surcharge);
    }

    const totalCharge = baseCharge + codSurcharge;

    return {
        pickupZoneId: pickupArea.zone_id,
        pickupZoneName: pickupArea.zone_name,

        dropZoneId: dropArea.zone_id,
        dropZoneName: dropArea.zone_name,

        volumetricWeight: Number(volumetricWeight.toFixed(2)),
        actualWeight: Number(numericActualWeight.toFixed(2)),
        billableWeight: Number(billableWeight.toFixed(2)),

        ratePerKg: Number(ratePerKg.toFixed(2)),
        baseCharge: Number(baseCharge.toFixed(2)),
        codSurcharge: Number(codSurcharge.toFixed(2)),
        totalCharge: Number(totalCharge.toFixed(2)),

        orderType: normalizedOrderType,
        paymentType: normalizedPaymentType,
    };
};

module.exports = {
    calculatePrice,
};