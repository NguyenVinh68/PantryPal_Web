import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { chapters, greetingFor, pickNextChapter } from "../story/chapters";
import { ChapterEyebrow } from "../components/Story";
import useCountUp from "../hooks/useCountUp";

const foodIcons = {
    meat: "🥩", seafood: "🐟", vegetable: "🥬", fruit: "🍎",
    dairy: "🧀", grain: "🍚", spice: "🧂", other: "🧺",
};

const foodLabels = {
    meat: "Thịt", seafood: "Hải sản", vegetable: "Rau củ", fruit: "Trái cây",
    dairy: "Sữa & trứng", grain: "Ngũ cốc", spice: "Gia vị", other: "Khác",
};

const sceneArt = {
    morning: ["☀️", "🥐", "🍳"],
    noon: ["🌤️", "🍜", "🥗"],
    afternoon: ["⛅", "🍵", "🍪"],
    evening: ["🌙", "🍲", "🕯️"],
    night: ["✨", "🥛", "🌙"],
};

// Số ngày từ hôm nay tới hạn dùng ("YYYY-MM-DD"); null nếu chưa có hạn.
function daysUntil(dateText) {
    if (!dateText) return null;
    const [y, m, d] = String(dateText).slice(0, 10).split("-").map(Number);
    const expiry = new Date(y, m - 1, d);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((expiry - today) / 86400000);
}

function formatShortDate(dateText) {
    if (!dateText) return "Chưa cập nhật";
    const [, m, d] = String(dateText).slice(0, 10).split("-");
    return `${d}/${m}`;
}

function StatTile({ tone = "green", cardClass = "", icon, label, value, note, loading, delay }) {
    const shown = useCountUp(loading ? 0 : value);
    return (
        <article className={`stat-card story-rise ${cardClass}`} style={{ "--delay": `${delay}ms` }}>
            <span className={`stat-icon stat-icon-${tone}`}>{icon}</span>
            <span className="stat-label">{label}</span>
            <strong>{loading ? "—" : shown}</strong>
            <span className="stat-note">{note}</span>
        </article>
    );
}

function Dashboard() {
    const { user } = useAuth();
    const [data, setData] = useState({ ingredients: [], recipes: [], plans: [], lists: [], friends: [] });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const load = async () => {
            // allSettled: một API lỗi (vd. bạn bè) không làm hỏng cả trang Tổng quan.
            const [ingredients, recipes, plans, lists, friends] = await Promise.allSettled([
                api.get("/ingredients"),
                api.get("/recipes"),
                api.get("/meal-plans"),
                api.get("/shopping-lists"),
                api.get("/friends"),
            ]);
            const pick = (result, fallback) => result.status === "fulfilled"
                ? (result.value.data.data ?? fallback)
                : fallback;

            if (ingredients.status === "rejected") {
                setError("Không thể tải dữ liệu nguyên liệu.");
            }

            setData({
                ingredients: pick(ingredients, []),
                recipes: pick(recipes, []),
                plans: pick(plans, []),
                lists: pick(lists, []),
                friends: pick(friends, { friends: [] }).friends || [],
            });
            setLoading(false);
        };

        load();
    }, []);

    const story = useMemo(() => {
        const withDays = data.ingredients.map((item) => ({ ...item, days: daysUntil(item.expiry_date) }));
        const urgent = withDays
            .filter((item) => item.days !== null && item.days >= 0 && item.days <= 3)
            .sort((a, b) => a.days - b.days);
        const expiredCount = withDays.filter((item) => item.days !== null && item.days < 0).length;
        const categoryCount = new Set(data.ingredients.map((item) => item.food_type || item.category).filter(Boolean)).size;

        const stats = {
            pantryCount: data.ingredients.length,
            urgentCount: urgent.length,
            expiredCount,
            recipeCount: data.recipes.length,
            planCount: data.plans.length,
            openListCount: data.lists.filter((list) => list.status !== "completed").length,
            friendCount: data.friends.length,
        };

        return { stats, urgent, categoryCount, hero: urgent[0] || null };
    }, [data]);

    const { stats, urgent, categoryCount, hero } = story;
    const [now] = useState(() => new Date());
    const greeting = greetingFor(now);
    const firstName = (user?.full_name || "bạn").trim().split(/\s+/).pop();
    const next = loading ? null : pickNextChapter(stats);

    const headline = (() => {
        if (loading) return "Đang mở cửa bếp…";
        if (stats.pantryCount === 0) return "Câu chuyện bắt đầu khi bạn mở tủ lạnh.";
        if (hero) {
            return hero.days === 0
                ? `Hôm nay, ${hero.name.toLocaleLowerCase("vi")} là nhân vật chính.`
                : `${hero.name} đang chờ được nấu trong ${hero.days} ngày tới.`;
        }
        if (stats.expiredCount > 0) return "Có vài món đã quá hạn — dọn tủ một chút nhé.";
        return "Mọi thứ trong tủ đều còn tươi. Một ngày đẹp để thử món mới.";
    })();

    const chapterStatus = {
        "/inventory": stats.pantryCount
            ? `${stats.pantryCount} nguyên liệu${stats.urgentCount ? ` · ${stats.urgentCount} cần dùng sớm` : ""}`
            : "Tủ đang trống",
        "/recipes": stats.recipeCount ? `${stats.recipeCount} công thức` : "Chưa có công thức",
        "/ai": "Sẵn sàng gợi ý",
        "/meal-plans": stats.planCount ? `${stats.planCount} thực đơn` : "Chưa lên thực đơn",
        "/shopping-list": stats.openListCount ? `${stats.openListCount} danh sách đang đi chợ` : "Không có gì cần mua",
        "/friends": stats.friendCount ? `${stats.friendCount} bạn bếp` : "Chưa kết bạn",
    };

    const art = sceneArt[greeting.scene];

    return (
        <main className="dashboard">
            <header className="dashboard-header story-rise">
                <div>
                    <ChapterEyebrow />
                    <h1>{greeting.text}, {firstName}.</h1>
                    <p className="subtitle">Đây là câu chuyện của căn bếp hôm nay.</p>
                </div>
                <div className="date-label">
                    {now.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}
                </div>
            </header>

            <section className={`hero-panel story-hero scene-${greeting.scene} story-rise`} style={{ "--delay": "80ms" }}>
                <div className="hero-copy">
                    <span className="hero-kicker"><span className="hero-kicker-dot" /> TRANG ĐẦU CỦA HÔM NAY</span>
                    <h2 className="story-headline" key={headline}>{headline}</h2>
                    {hero ? (
                        <p>Dùng trước <strong>{formatShortDate(hero.expiry_date)}</strong> · còn {Number(hero.quantity).toLocaleString("vi-VN")} {hero.unit}. Thử tìm một công thức có {hero.name.toLocaleLowerCase("vi")} nhé.</p>
                    ) : (
                        <p>Theo từng chương bên dưới: mở tủ, chọn món, lên thực đơn, đi chợ và chia sẻ.</p>
                    )}
                    <Link to={hero ? "/recipes" : "/inventory"} className="btn btn-hero">
                        {hero ? "Tìm món cho nhân vật chính" : "Mở tủ lạnh"} <span aria-hidden="true">↗</span>
                    </Link>
                </div>

                <div className="hero-artboard" aria-hidden="true">
                    <span className="hero-sky">{art[0]}</span>
                    <div className="hero-plate">
                        <span>{hero ? foodIcons[hero.food_type] || "🍽️" : art[1]}</span>
                        <i className="steam steam-1" /><i className="steam steam-2" /><i className="steam steam-3" />
                    </div>
                    <span className="hero-produce hero-produce-one">{art[2]}</span>
                    <span className="hero-produce hero-produce-two">🌿</span>
                    <span className="hero-produce hero-produce-three">🍋</span>
                    <div className="hero-fresh-note">
                        <span>✦</span>
                        <div>
                            <strong>{stats.pantryCount} nguyên liệu trong tủ</strong>
                            <small>{categoryCount} nhóm thực phẩm</small>
                        </div>
                    </div>
                </div>
            </section>

            <section className="stats-grid dashboard-stats">
                <StatTile delay={140} icon="🥬" label="Trong kho" value={stats.pantryCount} note="nguyên liệu đang có" loading={loading} />
                <StatTile delay={200} tone="amber" cardClass="warning-card" icon="⏳" label="Dùng sớm nhé" value={stats.urgentCount} note="hết hạn trong 3 ngày" loading={loading} />
                <StatTile delay={260} tone="rose" cardClass="danger-card" icon="♡" label="Cần kiểm tra" value={stats.expiredCount} note="đã quá hạn sử dụng" loading={loading} />
                <StatTile delay={320} tone="lime" icon="✳" label="Đa dạng" value={categoryCount} note="nhóm thực phẩm" loading={loading} />
            </section>

            <section className="journey story-rise" style={{ "--delay": "360ms" }} aria-labelledby="journey-title">
                <div className="section-heading">
                    <div>
                        <p className="eyebrow">MỤC LỤC CÂU CHUYỆN</p>
                        <h2 id="journey-title">Hành trình hôm nay</h2>
                    </div>
                    {next && <p className="journey-hint"><span aria-hidden="true">👉</span> {next.reason}</p>}
                </div>

                <ol className="journey-track">
                    {chapters.slice(1).map((chapter, i) => {
                        const isNext = next?.path === chapter.path;
                        return (
                            <li key={chapter.path} className={`journey-step ${isNext ? "is-next" : ""}`} style={{ "--i": i }}>
                                <Link to={chapter.path} className="journey-card">
                                    <span className="journey-dot" aria-hidden="true">{chapter.emoji}</span>
                                    <small>Chương {chapter.number}</small>
                                    <strong>{chapter.kicker}</strong>
                                    <span className="journey-status">{loading ? "…" : chapterStatus[chapter.path]}</span>
                                    {isNext && <span className="journey-flag">Nên làm tiếp</span>}
                                </Link>
                            </li>
                        );
                    })}
                </ol>
            </section>

            <section className="inventory-section story-rise" style={{ "--delay": "440ms" }}>
                <div className="section-heading">
                    <div>
                        <p className="eyebrow">NHÂN VẬT TRONG TỦ</p>
                        <h2>{urgent.length ? "Ai cần được nấu trước?" : "Kho thực phẩm"}</h2>
                    </div>
                    <Link to="/inventory" className="section-link">Xem toàn bộ kho <span aria-hidden="true">→</span></Link>
                </div>

                {loading && (
                    <div className="ingredient-list" aria-busy="true">
                        {[0, 1, 2].map((n) => <div key={n} className="ingredient-item skeleton" />)}
                    </div>
                )}

                {error && <p className="error-message">{error}</p>}

                {!loading && !error && data.ingredients.length === 0 && (
                    <div className="empty-state">
                        <span className="empty-state-icon">🧺</span>
                        <strong>Tủ lạnh đang chờ nhân vật đầu tiên</strong>
                        <p>Thêm vài nguyên liệu để câu chuyện bắt đầu.</p>
                        <Link to="/inventory" className="btn btn-primary">Thêm nguyên liệu <span aria-hidden="true">+</span></Link>
                    </div>
                )}

                {!loading && !error && data.ingredients.length > 0 && (
                    <div className="ingredient-list">
                        {[...data.ingredients]
                            .sort((a, b) => (daysUntil(a.expiry_date) ?? 9999) - (daysUntil(b.expiry_date) ?? 9999))
                            .slice(0, 9)
                            .map((item, i) => {
                                const days = daysUntil(item.expiry_date);
                                const tone = days === null ? "" : days < 0 ? "is-expired" : days <= 3 ? "is-urgent" : "";
                                return (
                                    <article className={`ingredient-item ${tone}`} key={item.id} style={{ "--i": i }}>
                                        <div className="ingredient-icon">{foodIcons[item.food_type] || "🧺"}</div>
                                        <div className="ingredient-info">
                                            <h3>{item.name}</h3>
                                            <p>{foodLabels[item.food_type] || item.category || "Chưa phân loại"}</p>
                                        </div>
                                        <div className="ingredient-quantity">
                                            <strong>{Number(item.quantity).toLocaleString("vi-VN")}</strong>
                                            <span>{item.unit}</span>
                                        </div>
                                        <div className="ingredient-expiry">
                                            <span>Hạn dùng</span>
                                            <strong>{formatShortDate(item.expiry_date)}</strong>
                                        </div>
                                    </article>
                                );
                            })}
                    </div>
                )}
            </section>
        </main>
    );
}

export default Dashboard;
