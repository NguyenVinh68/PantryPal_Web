import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [sessionNotice, setSessionNotice] = useState("");

    const refreshUser = useCallback(async () => {
        const token = sessionStorage.getItem("pantrypal_token");

        if (!token) {
            setUser(null);
            setLoading(false);
            return null;
        }

        try {
            const response = await api.get("/auth/me");
            setUser(response.data.user);
            return response.data.user;
        } catch {
            sessionStorage.removeItem("pantrypal_token");
            setUser(null);
            return null;
        } finally {
            setLoading(false);
        }
    }, []);

    // Khôi phục phiên đăng nhập
    useEffect(() => {
        refreshUser();
    }, [refreshUser]);

    // Lắng nghe sự kiện token hết hạn hoặc tài khoản bị khóa
    useEffect(() => {
        const handleAuthInvalid = (event) => {
            setUser(null);
            if (event.detail?.message) {
                setSessionNotice(event.detail.message);
            }
        };

        window.addEventListener("pantrypal:auth-invalid", handleAuthInvalid);
        return () => {
            window.removeEventListener("pantrypal:auth-invalid", handleAuthInvalid);
        };
    }, []);

    // Đăng nhập
    const login = async (email, password) => {
        setSessionNotice("");
        const response = await api.post("/auth/login", {
            email,
            password
        });

        sessionStorage.setItem(
            "pantrypal_token",
            response.data.token
        );

        setUser(response.data.user);

        return response.data;
    };

    // Đăng ký
    const register = async (fullName, email, password) => {
        setSessionNotice("");
        const response = await api.post("/auth/register", {
            fullName,
            email,
            password
        });

        sessionStorage.setItem(
            "pantrypal_token",
            response.data.token
        );

        setUser(response.data.user);

        return response.data;
    };

    // Đăng xuất
    const logout = () => {
        sessionStorage.removeItem("pantrypal_token");
        setUser(null);
        setSessionNotice("");
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                sessionNotice,
                isAuthenticated: Boolean(user),
                login,
                register,
                logout,
                refreshUser
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth phải được sử dụng bên trong AuthProvider."
        );
    }

    return context;
}
