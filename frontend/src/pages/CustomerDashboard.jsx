import { useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const CustomerDashboard = () => {
    const { user, logout } = useAuth();

    const [areas, setAreas] = useState([]);
    const [orders, setOrders] = useState([]);
    const [notifications, setNotifications] = useState([]);

    const [quote, setQuote] = useState(null);
    const [message, setMessage] = useState("");

    const [selectedOrder, setSelectedOrder] = useState(null);
    const [tracking, setTracking] = useState([]);

    const [formData, setFormData] = useState({
        pickupAddress: "",
        pickupAreaId: "",
        dropAddress: "",
        dropAreaId: "",
        length: "",
        breadth: "",
        height: "",
        actualWeight: "",
        orderType: "B2C",
        paymentType: "PREPAID",
        scheduledDeliveryDate: "",
    });

    useEffect(() => {
        loadAreas();
        loadOrders();
        loadNotifications();
    }, []);

    const loadAreas = async () => {
        try {
            const response = await api.get("/areas");
            setAreas(response.data.areas);
        } catch (error) {
            console.error("Failed to load areas:", error);
        }
    };

    const loadOrders = async () => {
        try {
            const response = await api.get("/orders");
            setOrders(response.data.orders);
        } catch (error) {
            console.error("Failed to load orders:", error);
        }
    };

    const loadNotifications = async () => {
        try {
            const response = await api.get("/notifications/me");
            setNotifications(response.data.notifications);
        } catch (error) {
            console.error("Failed to load notifications:", error);
        }
    };

    const handleChange = (event) => {
        setFormData({
            ...formData,
            [event.target.name]: event.target.value,
        });

        setQuote(null);
    };

    const getQuote = async () => {
        try {
            setMessage("");

            const response = await api.post(
                "/pricing/quote",
                formData
            );

            setQuote(response.data.quote);
        } catch (error) {
            setQuote(null);

            setMessage(
                error.response?.data?.message ||
                    "Failed to calculate price"
            );
        }
    };

    const createOrder = async () => {
        try {
            setMessage("");

            await api.post("/orders", formData);

            setMessage("Order created successfully");

            setQuote(null);

            setFormData({
                pickupAddress: "",
                pickupAreaId: "",
                dropAddress: "",
                dropAreaId: "",
                length: "",
                breadth: "",
                height: "",
                actualWeight: "",
                orderType: "B2C",
                paymentType: "PREPAID",
                scheduledDeliveryDate: "",
            });

            await loadOrders();
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                    "Failed to create order"
            );
        }
    };

    const loadTracking = async (order) => {
        try {
            const response = await api.get(
                `/orders/${order.id}/tracking`
            );

            setSelectedOrder(order);
            setTracking(response.data.tracking);
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                    "Failed to load tracking"
            );
        }
    };

    const rescheduleOrder = async (order) => {
        const newDate = window.prompt(
            "Enter new delivery date (YYYY-MM-DD)"
        );

        if (!newDate) {
            return;
        }

        const reason = window.prompt(
            "Reason for rescheduling"
        );

        try {
            await api.patch(
                `/reschedules/${order.id}`,
                {
                    newDate,
                    reason:
                        reason ||
                        "Customer requested reschedule",
                }
            );

            setMessage("Order rescheduled successfully");

            await loadOrders();
            await loadNotifications();

            if (selectedOrder?.id === order.id) {
                await loadTracking(order);
            }
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                    "Failed to reschedule order"
            );
        }
    };

    return (
        <div className="customer-dashboard">
            <header className="dashboard-header">
                <div>
                    <h1>📦 Last-Mile Delivery Tracker</h1>
                    <p>Welcome, {user?.name}</p>
                </div>

                <button onClick={logout}>
                    Logout
                </button>
            </header>

            {message && (
                <div className="message-box">
                    {message}
                </div>
            )}

            <section className="dashboard-section">
                <h2>Create New Order</h2>

                <div className="form-grid">
                    <div>
                        <label>Pickup Address</label>

                        <input
                            name="pickupAddress"
                            value={formData.pickupAddress}
                            onChange={handleChange}
                            placeholder="Enter pickup address"
                        />
                    </div>

                    <div>
                        <label>Pickup Area</label>

                        <select
                            name="pickupAreaId"
                            value={formData.pickupAreaId}
                            onChange={handleChange}
                        >
                            <option value="">
                                Select pickup area
                            </option>

                            {areas.map((area) => (
                                <option
                                    key={area.id}
                                    value={area.id}
                                >
                                    {area.name} - {area.zone_name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label>Drop Address</label>

                        <input
                            name="dropAddress"
                            value={formData.dropAddress}
                            onChange={handleChange}
                            placeholder="Enter drop address"
                        />
                    </div>

                    <div>
                        <label>Drop Area</label>

                        <select
                            name="dropAreaId"
                            value={formData.dropAreaId}
                            onChange={handleChange}
                        >
                            <option value="">
                                Select drop area
                            </option>

                            {areas.map((area) => (
                                <option
                                    key={area.id}
                                    value={area.id}
                                >
                                    {area.name} - {area.zone_name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label>Length (cm)</label>

                        <input
                            type="number"
                            name="length"
                            value={formData.length}
                            onChange={handleChange}
                        />
                    </div>

                    <div>
                        <label>Breadth (cm)</label>

                        <input
                            type="number"
                            name="breadth"
                            value={formData.breadth}
                            onChange={handleChange}
                        />
                    </div>

                    <div>
                        <label>Height (cm)</label>

                        <input
                            type="number"
                            name="height"
                            value={formData.height}
                            onChange={handleChange}
                        />
                    </div>

                    <div>
                        <label>Actual Weight (kg)</label>

                        <input
                            type="number"
                            name="actualWeight"
                            value={formData.actualWeight}
                            onChange={handleChange}
                        />
                    </div>

                    <div>
                        <label>Order Type</label>

                        <select
                            name="orderType"
                            value={formData.orderType}
                            onChange={handleChange}
                        >
                            <option value="B2C">
                                B2C
                            </option>

                            <option value="B2B">
                                B2B
                            </option>
                        </select>
                    </div>

                    <div>
                        <label>Payment Type</label>

                        <select
                            name="paymentType"
                            value={formData.paymentType}
                            onChange={handleChange}
                        >
                            <option value="PREPAID">
                                Prepaid
                            </option>

                            <option value="COD">
                                COD
                            </option>
                        </select>
                    </div>

                    <div>
                        <label>Delivery Date</label>

                        <input
                            type="date"
                            name="scheduledDeliveryDate"
                            value={
                                formData.scheduledDeliveryDate
                            }
                            onChange={handleChange}
                        />
                    </div>
                </div>

                <div className="action-row">
                    <button onClick={getQuote}>
                        Calculate Price
                    </button>

                    {quote && (
                        <button
                            onClick={createOrder}
                            className="success-button"
                        >
                            Confirm Order
                        </button>
                    )}
                </div>

                {quote && (
                    <div className="quote-card">
                        <h3>Price Quote</h3>

                        <p>
                            Pickup Zone:{" "}
                            <strong>
                                {quote.pickupZoneName}
                            </strong>
                        </p>

                        <p>
                            Drop Zone:{" "}
                            <strong>
                                {quote.dropZoneName}
                            </strong>
                        </p>

                        <p>
                            Volumetric Weight:{" "}
                            {quote.volumetricWeight} kg
                        </p>

                        <p>
                            Actual Weight:{" "}
                            {quote.actualWeight} kg
                        </p>

                        <p>
                            Billable Weight:{" "}
                            {quote.billableWeight} kg
                        </p>

                        <p>
                            Rate: ₹{quote.ratePerKg}/kg
                        </p>

                        <p>
                            Base Charge: ₹
                            {quote.baseCharge}
                        </p>

                        <p>
                            COD Surcharge: ₹
                            {quote.codSurcharge}
                        </p>

                        <h3>
                            Total: ₹{quote.totalCharge}
                        </h3>
                    </div>
                )}
            </section>

            <section className="dashboard-section">
                <h2>My Orders</h2>

                {orders.length === 0 ? (
                    <p>No orders yet.</p>
                ) : (
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Pickup</th>
                                    <th>Drop</th>
                                    <th>Status</th>
                                    <th>Total</th>
                                    <th>Date</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {orders.map((order) => (
                                    <tr key={order.id}>
                                        <td>
                                            {order.id.slice(
                                                0,
                                                8
                                            )}
                                            ...
                                        </td>

                                        <td>
                                            {
                                                order.pickup_area
                                            }
                                        </td>

                                        <td>
                                            {order.drop_area}
                                        </td>

                                        <td>
                                            <span className="status-badge">
                                                {
                                                    order.status
                                                }
                                            </span>
                                        </td>

                                        <td>
                                            ₹
                                            {
                                                order.total_charge
                                            }
                                        </td>

                                        <td>
                                            {order.scheduled_delivery_date
                                                ? new Date(
                                                      order.scheduled_delivery_date
                                                  ).toLocaleDateString()
                                                : "-"}
                                        </td>

                                        <td>
                                            <button
                                                onClick={() =>
                                                    loadTracking(
                                                        order
                                                    )
                                                }
                                            >
                                                Track
                                            </button>

                                            {order.status ===
                                                "FAILED" && (
                                                <button
                                                    onClick={() =>
                                                        rescheduleOrder(
                                                            order
                                                        )
                                                    }
                                                >
                                                    Reschedule
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {selectedOrder && (
                <section className="dashboard-section">
                    <h2>
                        Tracking -{" "}
                        {selectedOrder.id.slice(0, 8)}
                        ...
                    </h2>

                    {tracking.length === 0 ? (
                        <p>
                            No tracking history found.
                        </p>
                    ) : (
                        <div className="tracking-timeline">
                            {tracking.map((item) => (
                                <div
                                    key={item.id}
                                    className="tracking-item"
                                >
                                    <div className="tracking-dot" />

                                    <div>
                                        <strong>
                                            {item.status}
                                        </strong>

                                        <p>
                                            {item.remarks ||
                                                "Status updated"}
                                        </p>

                                        <small>
                                            Updated by{" "}
                                            {item.actor_name ||
                                                "System"}

                                            {item.actor_role
                                                ? ` (${item.actor_role})`
                                                : ""}
                                        </small>

                                        <br />

                                        <small>
                                            {item.created_at
                                                ? new Date(
                                                      item.created_at
                                                  ).toLocaleString()
                                                : ""}
                                        </small>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            <section className="dashboard-section">
                <h2>Notifications</h2>

                {notifications.length === 0 ? (
                    <p>No notifications.</p>
                ) : (
                    <div className="notification-list">
                        {notifications.map(
                            (notification) => (
                                <div
                                    key={notification.id}
                                    className="notification-card"
                                >
                                    <strong>
                                        {
                                            notification.type
                                        }
                                    </strong>

                                    <p>
                                        {
                                            notification.message
                                        }
                                    </p>

                                    <small>
                                        {
                                            notification.status
                                        }
                                    </small>
                                </div>
                            )
                        )}
                    </div>
                )}
            </section>
        </div>
    );
};

export default CustomerDashboard;