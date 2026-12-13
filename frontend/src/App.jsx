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
import Icon from "./components/Icon";
import "./App.css";

const navItems = [
    { to: "/", icon: "home", label: "Tổng quan" },
    { to: "/inventory", icon: "pantry", label: "Kho thực phẩm" },
    { to: "/recipes", icon: "recipe", label: "Công thức của tôi" },
    { to: "/ai", icon: "sparkle", label: "Trợ lý AI" },
    { to: "/meal-plans", icon: "calendar", label: "Thực đơn" },
    { to: "/shopping-list", icon: "cart", label: "Danh sách mua sắm" },
    { to: "/friends", icon: "friends", label: "Bạn bè" },
];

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

                <p className="sidebar-label">Bếp nhà mình</p>

                <nav className="sidebar-nav">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.to === "/"}
                            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                        >
                            <Icon name={item.icon} />
                            <span>{item.label}</span>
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
