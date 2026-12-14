import { useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const AdminDashboard = () => {
    const { user, logout } = useAuth();

    const [orders, setOrders] = useState([]);
    const [agents, setAgents] = useState([]);
    const [zones, setZones] = useState([]);
    const [areas, setAreas] = useState([]);
    const [rates, setRates] = useState([]);
    const [codSettings, setCodSettings] = useState([]);

    const [message, setMessage] = useState("");

    const [zoneForm, setZoneForm] = useState({
        name: "",
        description: "",
    });

    const [areaForm, setAreaForm] = useState({
        name: "",
        zoneId: "",
        latitude: "",
        longitude: "",
    });

    const [agentForm, setAgentForm] = useState({
        name: "",
        email: "",
        password: "",
        phone: "",
        currentLatitude: "",
        currentLongitude: "",
    });

    const [rateForm, setRateForm] = useState({
        orderType: "B2C",
        fromZoneId: "",
        toZoneId: "",
        ratePerKg: "",
    });

    const [codForm, setCodForm] = useState({
        orderType: "B2C",
        surcharge: "",
    });

    useEffect(() => {
        loadAll();
    }, []);

    const loadAll = async () => {
        await Promise.all([
            loadOrders(),
            loadAgents(),
            loadZones(),
            loadAreas(),
            loadRates(),
            loadCodSettings(),
        ]);
    };

    const loadOrders = async () => {
        try {
            const response = await api.get("/orders");
            setOrders(response.data.orders);
        } catch (error) {
            console.error("Failed to load orders:", error);
        }
    };

    const loadAgents = async () => {
        try {
            const response = await api.get("/agents");
            setAgents(response.data.agents);
        } catch (error) {
            console.error("Failed to load agents:", error);
        }
    };

    const loadZones = async () => {
        try {
            const response = await api.get("/zones");
            setZones(response.data.zones);
        } catch (error) {
            console.error("Failed to load zones:", error);
        }
    };

    const loadAreas = async () => {
        try {
            const response = await api.get("/areas");
            setAreas(response.data.areas);
        } catch (error) {
            console.error("Failed to load areas:", error);
        }
    };

    const loadRates = async () => {
        try {
            const response = await api.get("/rates/cards");
            setRates(response.data.rateCards);
        } catch (error) {
            console.error("Failed to load rate cards:", error);
        }
    };

    const loadCodSettings = async () => {
        try {
            const response = await api.get("/rates/cod");
            setCodSettings(response.data.codSettings);
        } catch (error) {
            console.error("Failed to load COD settings:", error);
        }
    };

    const autoAssign = async (orderId) => {
        try {
            setMessage("");

            const response = await api.post(
                "/assignments/auto",
                { orderId }
            );

            setMessage(
                `Assigned ${response.data.assignedAgent.name} successfully`
            );

            await loadOrders();
            await loadAgents();
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                    "Auto-assignment failed"
            );
        }
    };

    const createZone = async (event) => {
        event.preventDefault();

        try {
            setMessage("");

            await api.post("/zones", zoneForm);

            setMessage("Zone created successfully");

            setZoneForm({
                name: "",
                description: "",
            });

            await loadZones();
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                    "Failed to create zone"
            );
        }
    };

    const createArea = async (event) => {
        event.preventDefault();

        try {
            setMessage("");

            const latitude = Number(areaForm.latitude);
            const longitude = Number(areaForm.longitude);

            if (
                areaForm.latitude === "" ||
                areaForm.longitude === "" ||
                !Number.isFinite(latitude) ||
                !Number.isFinite(longitude) ||
                latitude < -90 ||
                latitude > 90 ||
                longitude < -180 ||
                longitude > 180
            ) {
                setMessage("Please enter valid latitude and longitude values");
                return;
            }

            const payload = {
                ...areaForm,
                latitude,
                longitude,
            };

            await api.post("/areas", payload);

            setMessage("Area created successfully");

            setAreaForm({
                name: "",
                zoneId: "",
                latitude: "",
                longitude: "",
            });

            await loadAreas();
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                    "Failed to create area"
            );
        }
    };

    const createAgent = async (event) => {
        event.preventDefault();

        try {
            setMessage("");

            const payload = {
                ...agentForm,
                currentLatitude:
                    agentForm.currentLatitude === ""
                        ? null
                        : Number(agentForm.currentLatitude),
                currentLongitude:
                    agentForm.currentLongitude === ""
                        ? null
                        : Number(agentForm.currentLongitude),
            };

            await api.post("/agents", payload);

            setMessage("Delivery agent created successfully");

            setAgentForm({
                name: "",
                email: "",
                password: "",
                phone: "",
                currentLatitude: "",
                currentLongitude: "",
            });

            await loadAgents();
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                    "Failed to create delivery agent"
            );
        }
    };

    const saveRateCard = async (event) => {
        event.preventDefault();

        try {
            setMessage("");

            await api.post("/rates/cards", {
                ...rateForm,
                ratePerKg: Number(rateForm.ratePerKg),
            });

            setMessage("Rate card saved successfully");

            setRateForm({
                orderType: "B2C",
                fromZoneId: "",
                toZoneId: "",
                ratePerKg: "",
            });

            await loadRates();
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                    "Failed to save rate card"
            );
        }
    };

    const saveCodSetting = async (event) => {
        event.preventDefault();

        try {
            setMessage("");

            await api.post("/rates/cod", {
                ...codForm,
                surcharge: Number(codForm.surcharge),
            });

            setMessage("COD setting saved successfully");

            setCodForm({
                orderType: "B2C",
                surcharge: "",
            });

            await loadCodSettings();
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                    "Failed to save COD setting"
            );
        }
    };

    return (
        <div className="admin-dashboard">
            <header className="dashboard-header">
                <div>
                    <h1>⚙️ Admin Dashboard</h1>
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
                <h2>All Orders</h2>

                {orders.length === 0 ? (
                    <p>No orders found.</p>
                ) : (
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Customer</th>
                                    <th>Pickup</th>
                                    <th>Drop</th>
                                    <th>Status</th>
                                    <th>Total</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {orders.map((order) => (
                                    <tr key={order.id}>
                                        <td>
                                            {order.id.slice(0, 8)}...
                                        </td>

                                        <td>
                                            {order.customer_name}
                                        </td>

                                        <td>
                                            {order.pickup_area}
                                        </td>

                                        <td>
                                            {order.drop_area}
                                        </td>

                                        <td>
                                            <span className="status-badge">
                                                {order.status}
                                            </span>
                                        </td>

                                        <td>
                                            ₹{order.total_charge}
                                        </td>

                                        <td>
                                            {[
                                                "CREATED",
                                                "RESCHEDULED",
                                            ].includes(order.status) && (
                                                <button
                                                    onClick={() =>
                                                        autoAssign(order.id)
                                                    }
                                                >
                                                    Auto Assign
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

            <section className="dashboard-section">
                <h2>Create Zone</h2>

                <form
                    className="admin-form"
                    onSubmit={createZone}
                >
                    <input
                        type="text"
                        placeholder="Zone name"
                        value={zoneForm.name}
                        onChange={(event) =>
                            setZoneForm({
                                ...zoneForm,
                                name: event.target.value,
                            })
                        }
                        required
                    />

                    <input
                        type="text"
                        placeholder="Description"
                        value={zoneForm.description}
                        onChange={(event) =>
                            setZoneForm({
                                ...zoneForm,
                                description:
                                    event.target.value,
                            })
                        }
                    />

                    <button type="submit">
                        Create Zone
                    </button>
                </form>
            </section>

            <section className="dashboard-section">
                <h2>Zones</h2>

                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Description</th>
                            </tr>
                        </thead>

                        <tbody>
                            {zones.map((zone) => (
                                <tr key={zone.id}>
                                    <td>{zone.name}</td>
                                    <td>
                                        {zone.description || "-"}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="dashboard-section">
                <h2>Create Area</h2>

                <form
                    className="admin-form"
                    onSubmit={createArea}
                >
                    <input
                        type="text"
                        placeholder="Area name"
                        value={areaForm.name}
                        onChange={(event) =>
                            setAreaForm({
                                ...areaForm,
                                name: event.target.value,
                            })
                        }
                        required
                    />

                    <select
                        value={areaForm.zoneId}
                        onChange={(event) =>
                            setAreaForm({
                                ...areaForm,
                                zoneId: event.target.value,
                            })
                        }
                        required
                    >
                        <option value="">
                            Select zone
                        </option>

                        {zones.map((zone) => (
                            <option
                                key={zone.id}
                                value={zone.id}
                            >
                                {zone.name}
                            </option>
                        ))}
                    </select>

                    <input
                        type="number"
                        step="any"
                        min="-90"
                        max="90"
                        placeholder="Latitude"
                        value={areaForm.latitude}
                        onChange={(event) =>
                            setAreaForm({
                                ...areaForm,
                                latitude: event.target.value,
                            })
                        }
                        required
                    />

                    <input
                        type="number"
                        step="any"
                        min="-180"
                        max="180"
                        placeholder="Longitude"
                        value={areaForm.longitude}
                        onChange={(event) =>
                            setAreaForm({
                                ...areaForm,
                                longitude: event.target.value,
                            })
                        }
                        required
                    />

                    <button type="submit">
                        Create Area
                    </button>
                </form>
            </section>

            <section className="dashboard-section">
                <h2>Areas</h2>

                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>Area</th>
                                <th>Zone</th>
                            </tr>
                        </thead>

                        <tbody>
                            {areas.map((area) => (
                                <tr key={area.id}>
                                    <td>{area.name}</td>
                                    <td>{area.zone_name}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="dashboard-section">
                <h2>Create Delivery Agent</h2>

                <form
                    className="admin-form admin-form-grid"
                    onSubmit={createAgent}
                >
                    <input
                        type="text"
                        placeholder="Agent name"
                        value={agentForm.name}
                        onChange={(event) =>
                            setAgentForm({
                                ...agentForm,
                                name: event.target.value,
                            })
                        }
                        required
                    />

                    <input
                        type="email"
                        placeholder="Email"
                        value={agentForm.email}
                        onChange={(event) =>
                            setAgentForm({
                                ...agentForm,
                                email: event.target.value,
                            })
                        }
                        required
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={agentForm.password}
                        onChange={(event) =>
                            setAgentForm({
                                ...agentForm,
                                password: event.target.value,
                            })
                        }
                        required
                    />

                    <input
                        type="text"
                        placeholder="Phone"
                        value={agentForm.phone}
                        onChange={(event) =>
                            setAgentForm({
                                ...agentForm,
                                phone: event.target.value,
                            })
                        }
                    />

                    <input
                        type="number"
                        step="any"
                        placeholder="Latitude"
                        value={agentForm.currentLatitude}
                        onChange={(event) =>
                            setAgentForm({
                                ...agentForm,
                                currentLatitude:
                                    event.target.value,
                            })
                        }
                    />

                    <input
                        type="number"
                        step="any"
                        placeholder="Longitude"
                        value={agentForm.currentLongitude}
                        onChange={(event) =>
                            setAgentForm({
                                ...agentForm,
                                currentLongitude:
                                    event.target.value,
                            })
                        }
                    />

                    <button type="submit">
                        Create Agent
                    </button>
                </form>
            </section>

            <section className="dashboard-section">
                <h2>Delivery Agents</h2>

                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Latitude</th>
                                <th>Longitude</th>
                                <th>Available</th>
                            </tr>
                        </thead>

                        <tbody>
                            {agents.map((agent) => (
                                <tr key={agent.agent_id}>
                                    <td>{agent.name}</td>
                                    <td>{agent.email}</td>
                                    <td>
                                        {agent.current_latitude ??
                                            "-"}
                                    </td>
                                    <td>
                                        {agent.current_longitude ??
                                            "-"}
                                    </td>
                                    <td>
                                        {agent.is_available
                                            ? "Yes"
                                            : "No"}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="dashboard-section">
                <h2>Configure Rate Card</h2>

                <form
                    className="admin-form"
                    onSubmit={saveRateCard}
                >
                    <select
                        value={rateForm.orderType}
                        onChange={(event) =>
                            setRateForm({
                                ...rateForm,
                                orderType: event.target.value,
                            })
                        }
                    >
                        <option value="B2C">B2C</option>
                        <option value="B2B">B2B</option>
                    </select>

                    <select
                        value={rateForm.fromZoneId}
                        onChange={(event) =>
                            setRateForm({
                                ...rateForm,
                                fromZoneId: event.target.value,
                            })
                        }
                        required
                    >
                        <option value="">
                            From Zone
                        </option>

                        {zones.map((zone) => (
                            <option
                                key={zone.id}
                                value={zone.id}
                            >
                                {zone.name}
                            </option>
                        ))}
                    </select>

                    <select
                        value={rateForm.toZoneId}
                        onChange={(event) =>
                            setRateForm({
                                ...rateForm,
                                toZoneId: event.target.value,
                            })
                        }
                        required
                    >
                        <option value="">
                            To Zone
                        </option>

                        {zones.map((zone) => (
                            <option
                                key={zone.id}
                                value={zone.id}
                            >
                                {zone.name}
                            </option>
                        ))}
                    </select>

                    <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Rate per kg"
                        value={rateForm.ratePerKg}
                        onChange={(event) =>
                            setRateForm({
                                ...rateForm,
                                ratePerKg: event.target.value,
                            })
                        }
                        required
                    />

                    <button type="submit">
                        Save Rate Card
                    </button>
                </form>
            </section>

            <section className="dashboard-section">
                <h2>Rate Cards</h2>

                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>Type</th>
                                <th>From Zone</th>
                                <th>To Zone</th>
                                <th>Rate / kg</th>
                            </tr>
                        </thead>

                        <tbody>
                            {rates.map((rate) => (
                                <tr key={rate.id}>
                                    <td>{rate.order_type}</td>
                                    <td>
                                        {rate.from_zone_name}
                                    </td>
                                    <td>
                                        {rate.to_zone_name}
                                    </td>
                                    <td>
                                        ₹{rate.rate_per_kg}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="dashboard-section">
                <h2>Configure COD Surcharge</h2>

                <form
                    className="admin-form"
                    onSubmit={saveCodSetting}
                >
                    <select
                        value={codForm.orderType}
                        onChange={(event) =>
                            setCodForm({
                                ...codForm,
                                orderType: event.target.value,
                            })
                        }
                    >
                        <option value="B2C">B2C</option>
                        <option value="B2B">B2B</option>
                    </select>

                    <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="COD surcharge"
                        value={codForm.surcharge}
                        onChange={(event) =>
                            setCodForm({
                                ...codForm,
                                surcharge: event.target.value,
                            })
                        }
                        required
                    />

                    <button type="submit">
                        Save COD Setting
                    </button>
                </form>
            </section>

            <section className="dashboard-section">
                <h2>COD Settings</h2>

                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>Order Type</th>
                                <th>Surcharge</th>
                            </tr>
                        </thead>

                        <tbody>
                            {codSettings.map((setting) => (
                                <tr key={setting.id}>
                                    <td>
                                        {setting.order_type}
                                    </td>
                                    <td>
                                        ₹{setting.surcharge}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
};

export default AdminDashboard;
