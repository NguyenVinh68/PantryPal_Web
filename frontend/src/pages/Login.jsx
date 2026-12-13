import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import StoryShowcase from "../components/StoryShowcase";

function Login() {
    const navigate = useNavigate();
    const { login, sessionNotice } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            await login(email, password);
            navigate("/", { replace: true });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể đăng nhập. Vui lòng thử lại."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <StoryShowcase />
            <form className="auth-card" onSubmit={handleSubmit}>
                <div className="auth-brand">
                    <h1>Chào mừng trở lại</h1>
                </div>
                <p className="auth-subtitle">Đăng nhập vào tài khoản gia đình của bạn</p>

                {(error || sessionNotice) && (
                    <div className="auth-error">{error || sessionNotice}</div>
                )}

                <label htmlFor="email">Email</label>
                <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Nhập email"
                    autoComplete="email"
                    required
                />

                <label htmlFor="password">Mật khẩu</label>
                <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu"
                    autoComplete="current-password"
                    required
                />

                <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? "Đang đăng nhập..." : "Đăng nhập"}
                </button>

                <p className="auth-switch">
                    Chưa có tài khoản?{" "}
                    <Link to="/register">Đăng ký ngay</Link>
                </p>
            </form>
        </div>
    );
}

export default Login;
