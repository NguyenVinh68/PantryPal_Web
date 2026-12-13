import { useEffect } from "react";
import { BrowserRouter, Routes, Route, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";

import Dashboard from "./pages/Dashboard";
import Inventory from "./pages/Inventory";
import Recipes from "./pages/Recipes";
import Friends from "./pages/Friends";
import MealPlans from "./pages/MealPlans";
import ShoppingList from "./pages/ShoppingList";
import AIKitchen from "./pages/AIKitchen";
import Login from "./pages/Login";
import Register from "./pages/Register";

import { AuthProvider, useAuth } from "./context/AuthContext";
import Icon from "./components/Icon";
import { chapters } from "./story/chapters";
import { NextChapter } from "./components/Story";
import "./App.css";


function ProtectedRoute() {
    const { isAuthenticated, loading } = useAuth();

    if (loading) {
        return <div className="app-loading"><span className="spinner" aria-hidden="true" /> Đang kiểm tra đăng nhập...</div>;
    }

    return isAuthenticated
        ? <Outlet />
        : <Navigate to="/login" replace />;
}

function PublicOnlyRoute() {
    const { isAuthenticated, loading } = useAuth();

    if (loading) {
        return <div className="app-loading"><span className="spinner" aria-hidden="true" /> Đang kiểm tra đăng nhập...</div>;
    }

    if (!isAuthenticated) {
        return <Outlet />;
    }

    return <Navigate to="/" replace />;
}

function AppLayout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    // Sang chương mới thì bắt đầu đọc từ đầu trang.
    useEffect(() => {
        window.scrollTo({ top: 0 });
    }, [location.pathname]);

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    return (
        <div className="app">
            <aside className="sidebar">
                <div className="sidebar-top-row">
                    <div className="brand">
                        <span className="brand-icon"><Icon name="leaf" size={20} strokeWidth={2} /></span>
                        <span>PantryPal</span>
                    </div>
                    <button
                        type="button"
                        className="mobile-logout-btn"
                        onClick={handleLogout}
                        aria-label="Đăng xuất"
                    >
                        <Icon name="logout" size={18} />
                    </button>
                </div>

                <p className="sidebar-label">Một ngày trong bếp</p>

                <nav className="sidebar-nav">
                    {chapters.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/"}
                            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                        >
                            <Icon name={item.icon} />
                            <span>{item.nav}</span>
                            <small className="nav-chapter" aria-hidden="true">
                                {item.number === 0 ? "✦" : item.number}
                            </small>
                        </NavLink>
                    ))}
                </nav>

                <div className="sidebar-bottom">
                    <div className="profile-avatar">
                        {user?.full_name?.charAt(0)?.toUpperCase() || "U"}
                    </div>

                    <div className="profile-meta">
                        <strong>{user?.full_name || "Người dùng"}</strong>
                        <span>{user?.email || "PantryPal Member"}</span>
                    </div>
                    <button type="button" className="btn-link-logout" onClick={handleLogout} aria-label="Đăng xuất" title="Đăng xuất">
                        <Icon name="logout" size={18} />
                    </button>
                </div>
            </aside>

            <div className="main-content">
                {/* key theo đường dẫn: mỗi lần đổi chương, khối này được dựng lại và chạy hiệu ứng "lật trang" */}
                <div className="page-turn" key={location.pathname}>
                    <Outlet />
                    {location.pathname !== "/" && <NextChapter />}
                </div>
            </div>
        </div>
    );
}

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    <Route element={<PublicOnlyRoute />}>
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                    </Route>

                    <Route element={<ProtectedRoute />}>
                        <Route element={<AppLayout />}>
                            <Route path="/" element={<Dashboard />} />
                            <Route path="/inventory" element={<Inventory />} />
                            <Route path="/recipes" element={<Recipes />} />
                            <Route path="/ai" element={<AIKitchen />} />
                            <Route path="/friends" element={<Friends />} />
                            <Route path="/community" element={<Navigate to="/friends" replace />} />
                            <Route path="/meal-plans" element={<MealPlans />} />
                            <Route path="/shopping-list" element={<ShoppingList />} />
                        </Route>
                    </Route>

                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
