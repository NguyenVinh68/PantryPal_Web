import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import StoryShowcase from "../components/StoryShowcase";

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
            <StoryShowcase />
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
