import axios from "axios";

const apiBaseUrl = import.meta.env.VITE_API_URL
    || (import.meta.env.DEV ? "http://localhost:5000/api" : "/api");

const api = axios.create({
    baseURL: apiBaseUrl,
    headers: {
        "Content-Type": "application/json",
    },
});

// Tự động đính kèm JWT vào mỗi request
api.interceptors.request.use(
    (config) => {
        const token = sessionStorage.getItem("pantrypal_token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Tự động xử lý khi phiên hết hạn hoặc tài khoản bị khóa
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        const code = error.response?.data?.code;
        const requestUrl = error.config?.url || "";

        if (
            !requestUrl.includes("/auth/login") &&
            !requestUrl.includes("/auth/register") &&
            (status === 401 || code === "ACCOUNT_LOCKED")
        ) {
            sessionStorage.removeItem("pantrypal_token");
            window.dispatchEvent(
                new CustomEvent("pantrypal:auth-invalid", {
                    detail: {
                        message: error.response?.data?.message || ""
                    }
                })
            );
        }

        return Promise.reject(error);
    }
);

export default api;
