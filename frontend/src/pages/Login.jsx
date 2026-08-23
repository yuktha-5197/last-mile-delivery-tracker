import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const Login = () => {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });

    const [message, setMessage] = useState("");

    const handleChange = (event) => {
        setFormData({
            ...formData,
            [event.target.name]: event.target.value,
        });
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        try {
            setMessage("");

            const response = await api.post(
                "/auth/login",
                formData
            );

            const {
                token,
                user,
            } = response.data;

            login(token, user);

            if (user.role === "CUSTOMER") {
                navigate("/customer");
            } else if (user.role === "ADMIN") {
                navigate("/admin");
            } else if (user.role === "AGENT") {
                navigate("/agent");
            }
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Login failed"
            );
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <h1>🚚 Last-Mile Delivery Tracker</h1>

                <h2>Login</h2>

                {message && (
                    <p className="error-message">
                        {message}
                    </p>
                )}

                <form onSubmit={handleSubmit}>
                    <label>Email</label>

                    <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                    />

                    <label>Password</label>

                    <input
                        type="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                    />

                    <button type="submit">
                        Login
                    </button>
                </form>

                <p>
                    New customer?{" "}
                    <Link to="/register">
                        Create account
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default Login;