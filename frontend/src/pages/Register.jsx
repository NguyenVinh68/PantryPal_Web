import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Icon from "../components/Icon";

function Register() {
    const navigate = useNavigate();
    const { register } = useAuth();

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (password.length < 12) {
            setError("Mật khẩu phải có ít nhất 12 ký tự.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Xác nhận mật khẩu không khớp.");
            return;
        }

        setLoading(true);

        try {
            await register(fullName, email, password);
            navigate("/", { replace: true });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể tạo tài khoản. Vui lòng thử lại."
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
                    <h1>Tạo tài khoản</h1>
                </div>
                <p className="auth-subtitle">Bắt đầu quản lý căn bếp của bạn chỉ trong một phút</p>

                {error && (
                    <div className="auth-error">{error}</div>
                )}

                <label htmlFor="fullName">Họ và tên</label>
                <input
                    id="fullName"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    maxLength={100}
                    autoComplete="name"
                    required
                />

                <label htmlFor="email">Email</label>
                <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@example.com"
                    maxLength={150}
                    autoComplete="email"
                    required
                />

                <label htmlFor="password">Mật khẩu (tối thiểu 12 ký tự)</label>
                <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu"
                    minLength={12}
                    autoComplete="new-password"
                    required
                />

                <label htmlFor="confirmPassword">
                    Xác nhận mật khẩu
                </label>
                <input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    autoComplete="new-password"
                    required
                />

                <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? "Đang tạo tài khoản..." : "Đăng ký"}
                </button>

                <p className="auth-switch">
                    Đã có tài khoản?{" "}
                    <Link to="/login">Đăng nhập</Link>
                </p>
            </form>
        </div>
    );
}

export default Register;
