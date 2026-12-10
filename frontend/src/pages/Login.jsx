import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Icon from "../components/Icon";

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
            <aside className="auth-showcase" aria-hidden="true">
                <div className="auth-showcase-brand">
                    <span className="brand-icon"><Icon name="leaf" size={20} strokeWidth={2} /></span>
                    PantryPal
                </div>
                <div className="auth-showcase-copy">
                    <h2>Biết trong bếp có gì,<br />nấu gì cũng dễ.</h2>
                    <p>Theo dõi hạn dùng, lên thực đơn cả tuần và để trợ lý AI gợi ý món từ chính nguyên liệu nhà bạn.</p>
                </div>
                <ul className="auth-showcase-list">
                    <li><span>🥬</span> Nhắc nguyên liệu sắp hết hạn</li>
                    <li><span>📅</span> Thực đơn &amp; danh sách đi chợ tự động</li>
                    <li><span>✦</span> Gợi ý món bằng AI</li>
                </ul>
            </aside>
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
