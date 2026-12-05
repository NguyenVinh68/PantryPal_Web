import { BrowserRouter, Routes, Route, NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";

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
import "./App.css";

function ProtectedRoute() {
    const { isAuthenticated, loading } = useAuth();

    if (loading) {
        return <p className="status-message" style={{ padding: 32 }}>Đang kiểm tra đăng nhập...</p>;
    }

    return isAuthenticated
        ? <Outlet />
        : <Navigate to="/login" replace />;
}

function PublicOnlyRoute() {
    const { isAuthenticated, loading } = useAuth();

    if (loading) {
        return <p className="status-message" style={{ padding: 32 }}>Đang kiểm tra đăng nhập...</p>;
    }

    if (!isAuthenticated) {
        return <Outlet />;
    }

    return <Navigate to="/" replace />;
}

function AppLayout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    return (
        <div className="app">
            <aside className="sidebar">
                <div className="sidebar-top-row">
                    <div className="brand">
                        <span className="brand-icon">P</span>
                        <span>PantryPal</span>
                    </div>
                    <button
                        type="button"
                        className="mobile-logout-btn"
                        onClick={handleLogout}
                    >
                        Đăng xuất
                    </button>
                </div>

                <p className="sidebar-label">MENU GIA ĐÌNH</p>

                <nav className="sidebar-nav">
                    <NavLink to="/" end className={({ isActive }) =>
                        `nav-item ${isActive ? "active" : ""}`
                    }>
                        <span>▦</span>
                        Tổng quan
                    </NavLink>

                    <NavLink to="/inventory" className={({ isActive }) =>
                        `nav-item ${isActive ? "active" : ""}`
                    }>
                        <span>🥬</span>
                        Kho thực phẩm
                    </NavLink>

                    <NavLink to="/recipes" className={({ isActive }) =>
                        `nav-item ${isActive ? "active" : ""}`
                    }>
                        <span>🍳</span>
                        Công thức của tôi
                    </NavLink>

                    <NavLink to="/ai" className={({ isActive }) =>
                        `nav-item ${isActive ? "active" : ""}`
                    }>
                        <span>✦</span>
                        Trợ lý AI
                    </NavLink>

                    <NavLink to="/friends" className={({ isActive }) =>
                        `nav-item ${isActive ? "active" : ""}`
                    }>
                        <span>🫶</span>
                        Bạn bè
                    </NavLink>

                    <NavLink to="/meal-plans" className={({ isActive }) =>
                        `nav-item ${isActive ? "active" : ""}`
                    }>
                        <span>📅</span>
                        Thực đơn
                    </NavLink>

                    <NavLink to="/shopping-list" className={({ isActive }) =>
                        `nav-item ${isActive ? "active" : ""}`
                    }>
                        <span>🛒</span>
                        Danh sách mua sắm
                    </NavLink>
                </nav>

                <div className="sidebar-bottom">
                    <div className="profile-avatar">
                        {user?.full_name?.charAt(0)?.toUpperCase() || "U"}
                    </div>

                    <div className="profile-meta">
                        <strong>{user?.full_name || "Người dùng"}</strong>
                        <span>{user?.email || "PantryPal Member"}</span>
                        <button type="button" className="btn-link-logout" onClick={handleLogout}>
                            Đăng xuất
                        </button>
                    </div>
                </div>
            </aside>

            <div className="main-content">
                <Outlet />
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
