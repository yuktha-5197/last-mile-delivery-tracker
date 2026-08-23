const {
    calculatePrice,
} = require("../services/pricingService");

const getPriceQuote = async (req, res) => {
    try {
        const {
            pickupAreaId,
            dropAreaId,
            length,
            breadth,
            height,
            actualWeight,
            orderType,
            paymentType,
        } = req.body;

        if (
            !pickupAreaId ||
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
                message: "All pricing fields are required",
            });
        }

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

        res.json({
            success: true,
            message: "Price calculated successfully",
            quote,
        });
    } catch (error) {
        console.error("Pricing error:", error);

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
            message: "Failed to calculate price",
        });
    }
};

module.exports = {
    getPriceQuote,
};