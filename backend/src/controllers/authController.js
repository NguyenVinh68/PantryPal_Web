const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const authModel = require("../models/authModel");

const generateToken = (user) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET chưa được cấu hình trong file .env.");
    }

    return jwt.sign(
        { id: user.id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );
};

// Đăng ký tài khoản (luôn tạo role = 'user', không cho tự đăng ký Admin)
const register = async (req, res) => {
    try {
        const { fullName, email, password } = req.body;

        if (!fullName || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Vui lòng nhập đầy đủ họ tên, email và mật khẩu."
            });
        }

        const normalizedName = String(fullName).trim();
        const normalizedEmail = String(email).trim().toLowerCase();

        if (!normalizedName || normalizedName.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Họ tên không hợp lệ hoặc vượt quá 100 ký tự."
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Email không hợp lệ."
            });
        }

        if (normalizedEmail.length > 150) {
            return res.status(400).json({
                success: false,
                message: "Email không được vượt quá 150 ký tự."
            });
        }

        if (typeof password !== "string" || password.length < 12) {
            return res.status(400).json({
                success: false,
                message: "Mật khẩu phải có ít nhất 12 ký tự."
            });
        }

        const existingUser = await authModel.findUserByEmail(normalizedEmail);

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email này đã được đăng ký."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const user = await authModel.createUser({
            fullName: normalizedName,
            email: normalizedEmail,
            passwordHash
        });

        const token = generateToken(user);

        return res.status(201).json({
            success: true,
            message: "Đăng ký tài khoản thành công.",
            token,
            user
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Email này đã được đăng ký."
            });
        }

        console.error("Register error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Không thể đăng ký tài khoản."
        });
    }
};

// Đăng nhập
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Vui lòng nhập email và mật khẩu."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await authModel.findUserByEmail(normalizedEmail);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Email hoặc mật khẩu không chính xác."
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Email hoặc mật khẩu không chính xác."
            });
        }

        if (user.account_status === "locked") {
            return res.status(403).json({
                success: false,
                code: "ACCOUNT_LOCKED",
                message: "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên."
            });
        }

        const safeUser = {
            id: user.id,
            full_name: user.full_name,
            email: user.email,
            role: user.role,
            account_status: user.account_status,
            created_at: user.created_at
        };

        const token = generateToken(safeUser);

        return res.status(200).json({
            success: true,
            message: "Đăng nhập thành công.",
            token,
            user: safeUser
        });
    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Không thể đăng nhập."
        });
    }
};

// Lấy thông tin tài khoản đang đăng nhập
const getMe = async (req, res) => {
    try {
        const user = await authModel.findUserById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy tài khoản."
            });
        }

        return res.status(200).json({
            success: true,
            user
        });
    } catch (error) {
        console.error("Get me error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Không thể lấy thông tin tài khoản."
        });
    }
};

module.exports = {
    register,
    login,
    getMe
};
