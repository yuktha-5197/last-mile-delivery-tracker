import { useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const AgentDashboard = () => {
    const { user, logout } = useAuth();

    const [orders, setOrders] = useState([]);
    const [message, setMessage] = useState("");
    const [remarks, setRemarks] = useState({});

    useEffect(() => {
        loadOrders();
    }, []);

    const loadOrders = async () => {
        try {
            const response = await api.get("/agents/me/orders");
            setOrders(response.data.orders);
        } catch (error) {
            console.error("Failed to load assigned orders:", error);

            setMessage(
                error.response?.data?.message ||
                    "Failed to load assigned orders"
            );
        }
    };

    const updateStatus = async (orderId, status) => {
        try {
            setMessage("");

            await api.patch(
                `/agents/orders/${orderId}/status`,
                {
                    status,
                    remarks:
                        remarks[orderId] ||
                        `Order updated to ${status}`,
                }
            );

            setMessage(
                `Order updated to ${status.replaceAll("_", " ")}`
            );

            setRemarks({
                ...remarks,
                [orderId]: "",
            });

            await loadOrders();
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                    "Failed to update order status"
            );
        }
    };

    const getAllowedAction = (status) => {
        if (status === "ASSIGNED") {
            return "PICKED_UP";
        }

        if (status === "PICKED_UP") {
            return "IN_TRANSIT";
        }

        if (status === "IN_TRANSIT") {
            return "OUT_FOR_DELIVERY";
        }

        if (status === "OUT_FOR_DELIVERY") {
            return "DELIVERED";
        }

        return null;
    };

    return (
        <div className="agent-dashboard">
            <header className="dashboard-header">
                <div>
                    <h1>🚚 Delivery Agent Dashboard</h1>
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
                <h2>My Assigned Deliveries</h2>

                {orders.length === 0 ? (
                    <p>No active deliveries assigned.</p>
                ) : (
                    <div className="agent-order-list">
                        {orders.map((order) => {
                            const nextStatus =
                                getAllowedAction(order.status);

                            return (
                                <div
                                    key={order.id}
                                    className="agent-order-card"
                                >
                                    <div className="agent-order-header">
                                        <div>
                                            <h3>
                                                Order{" "}
                                                {order.id.slice(
                                                    0,
                                                    8
                                                )}
                                                ...
                                            </h3>

                                            <span className="status-badge">
                                                {order.status}
                                            </span>
                                        </div>

                                        <strong>
                                            ₹
                                            {order.total_charge}
                                        </strong>
                                    </div>

                                    <div className="agent-address-grid">
                                        <div>
                                            <strong>
                                                Pickup
                                            </strong>

                                            <p>
                                                {
                                                    order.pickup_address
                                                }
                                            </p>

                                            <small>
                                                {
                                                    order.pickup_area
                                                }
                                            </small>
                                        </div>

                                        <div>
                                            <strong>
                                                Drop
                                            </strong>

                                            <p>
                                                {
                                                    order.drop_address
                                                }
                                            </p>

                                            <small>
                                                {
                                                    order.drop_area
                                                }
                                            </small>
                                        </div>
                                    </div>

                                    <p>
                                        Scheduled delivery:{" "}
                                        {order.scheduled_delivery_date
                                            ? new Date(
                                                  order.scheduled_delivery_date
                                              ).toLocaleDateString()
                                            : "-"}
                                    </p>

                                    <textarea
                                        placeholder="Add remarks"
                                        value={
                                            remarks[order.id] ||
                                            ""
                                        }
                                        onChange={(event) =>
                                            setRemarks({
                                                ...remarks,
                                                [order.id]:
                                                    event
                                                        .target
                                                        .value,
                                            })
                                        }
                                    />

                                    <div className="agent-actions">
                                        {nextStatus && (
                                            <button
                                                onClick={() =>
                                                    updateStatus(
                                                        order.id,
                                                        nextStatus
                                                    )
                                                }
                                            >
                                                Mark{" "}
                                                {nextStatus.replaceAll(
                                                    "_",
                                                    " "
                                                )}
                                            </button>
                                        )}

                                        {[
                                            "ASSIGNED",
                                            "PICKED_UP",
                                            "IN_TRANSIT",
                                            "OUT_FOR_DELIVERY",
                                        ].includes(
                                            order.status
                                        ) && (
                                            <button
                                                className="danger-button"
                                                onClick={() =>
                                                    updateStatus(
                                                        order.id,
                                                        "FAILED"
                                                    )
                                                }
                                            >
                                                Mark Failed
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
};

export default AgentDashboard;