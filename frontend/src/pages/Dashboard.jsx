
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

const foodIcons = {
    meat: "🥩", seafood: "🐟", vegetable: "🥬", fruit: "🍎",
    dairy: "🧀", grain: "🍚", spice: "🧂", other: "🧺",
};

const foodLabels = {
    meat: "Thịt", seafood: "Hải sản", vegetable: "Rau củ", fruit: "Trái cây",
    dairy: "Sữa & trứng", grain: "Ngũ cốc", spice: "Gia vị", other: "Khác",
};

function Dashboard() {
    const [ingredients, setIngredients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchIngredients = async () => {
            try {
                const response = await api.get("/ingredients");
                setIngredients(response.data.data || []);
            } catch (err) {
                console.error("Lỗi tải nguyên liệu:", err);
                setError("Không thể tải dữ liệu nguyên liệu.");
            } finally {
                setLoading(false);
            }
        };

        fetchIngredients();
    }, []);

    const expiringSoon = ingredients.filter((item) => {
        if (!item.expiry_date) return false;

        const expiry = new Date(item.expiry_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const days = Math.ceil(
            (expiry - today) / (1000 * 60 * 60 * 24)
        );

        return days >= 0 && days <= 3;
    });

    const expiredCount = ingredients.filter((item) => {
        if (!item.expiry_date) return false;

        const expiry = new Date(item.expiry_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        expiry.setHours(0, 0, 0, 0);

        return expiry < today;
    }).length;

    const categoryCount = new Set(
        ingredients.map((item) => item.food_type || item.category).filter(Boolean)
    ).size;

    const formatExpiry = (value) => value
        ? new Date(value).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" })
        : "Chưa cập nhật";

    return (
        <main className="dashboard">
            <header className="dashboard-header">
                <div>
                    <p className="eyebrow">PANTRYPAL <span className="eyebrow-divider">/</span> BẾP CỦA BẠN</p>
                    <h1>Bếp nhà mình, luôn trong tầm tay.</h1>
                    <p className="subtitle">
                        Một chút sắp xếp hôm nay, thêm nhiều bữa ngon ngày mai.
                    </p>
                </div>

                <div className="date-label">
                    {new Date().toLocaleDateString("vi-VN", {
                        weekday: "long",
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                    })}
                </div>
            </header>

            <section className="hero-panel">
                <div className="hero-copy">
                    <span className="hero-kicker"><span className="hero-kicker-dot" /> MẸO NHỎ CHO BẾP XANH</span>
                    <h2>Ăn ngon hơn,<br />dễ dàng mỗi ngày.</h2>
                    <p>Lên ý tưởng món ăn từ những gì bạn đã có sẵn trong bếp.</p>
                    <Link to="/recipes" className="btn btn-hero">
                        Khám phá công thức <span aria-hidden="true">↗</span>
                    </Link>
                </div>
                <div className="hero-artboard" aria-hidden="true">
                    <div className="hero-plate"><span>🥗</span></div>
                    <span className="hero-produce hero-produce-one">🥑</span>
                    <span className="hero-produce hero-produce-two">🍋</span>
                    <span className="hero-produce hero-produce-three">🍅</span>
                    <div className="hero-fresh-note"><span>✦</span><div><strong>Tươi ngon mỗi ngày</strong><small>Bắt đầu từ căn bếp của bạn</small></div></div>
                </div>
            </section>

            <section className="stats-grid dashboard-stats">
                <article className="stat-card">
                    <span className="stat-icon stat-icon-green">🥬</span>
                    <span className="stat-label">Trong kho</span>
                    <strong>{loading ? "—" : ingredients.length}</strong>
                    <span className="stat-note">nguyên liệu đang có</span>
                </article>
                <article className="stat-card warning-card">
                    <span className="stat-icon stat-icon-amber">⏳</span>
                    <span className="stat-label">Dùng sớm nhé</span>
                    <strong>{loading ? "—" : expiringSoon.length}</strong>
                    <span className="stat-note">hết hạn trong 3 ngày</span>
                </article>
                <article className="stat-card danger-card">
                    <span className="stat-icon stat-icon-rose">♡</span>
                    <span className="stat-label">Cần kiểm tra</span>
                    <strong>{loading ? "—" : expiredCount}</strong>
                    <span className="stat-note">đã quá hạn sử dụng</span>
                </article>
                <article className="stat-card">
                    <span className="stat-icon stat-icon-lime">✳</span>
                    <span className="stat-label">Đa dạng</span>
                    <strong>{loading ? "—" : categoryCount}</strong>
                    <span className="stat-note">nhóm thực phẩm</span>
                </article>
            </section>

            <section className="inventory-section">
                <div className="section-heading">
                    <div>
                        <p className="eyebrow">TỔ CHỨC THÔNG MINH</p>
                        <h2>Kho thực phẩm</h2>
                    </div>
                    <Link to="/inventory" className="section-link">Xem toàn bộ kho <span aria-hidden="true">→</span></Link>
                </div>

                {loading && <p className="status-message">Đang tải dữ liệu...</p>}

                {error && <p className="error-message">{error}</p>}

                {!loading && !error && ingredients.length === 0 && (
                    <div className="empty-state">
                        <span className="empty-state-icon">🧺</span>
                        <strong>Kho bếp của bạn đang trống</strong>
                        <p>Thêm vài nguyên liệu để bắt đầu quản lý bữa ăn thật nhẹ nhàng.</p>
                        <Link to="/inventory" className="btn btn-primary">Thêm nguyên liệu <span aria-hidden="true">+</span></Link>
                    </div>
                )}

                {!loading && !error && ingredients.length > 0 && (
                    <div className="ingredient-list">
                        {ingredients.slice(0, 9).map((item) => (
                            <article className="ingredient-item" key={item.id}>
                                <div className="ingredient-icon">{foodIcons[item.food_type] || "🧺"}</div>

                                <div className="ingredient-info">
                                    <h3>{item.name}</h3>
                                    <p>{foodLabels[item.food_type] || item.category || "Chưa phân loại"}</p>
                                </div>

                                <div className="ingredient-quantity">
                                    <strong>
                                        {Number(item.quantity).toLocaleString("vi-VN")}
                                    </strong>
                                    <span>{item.unit}</span>
                                </div>

                                <div className="ingredient-expiry">
                                    <span>Hạn dùng</span>
                                    <strong>{formatExpiry(item.expiry_date)}</strong>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}

export default Dashboard;
