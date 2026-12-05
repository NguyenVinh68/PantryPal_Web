const jwt = require("jsonwebtoken");
const authModel = require("../models/authModel");

const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Vui lòng đăng nhập để tiếp tục."
            });
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Token không hợp lệ."
            });
        }

        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET chưa được cấu hình.");

            return res.status(500).json({
                success: false,
                message: "Lỗi cấu hình xác thực."
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (!Number.isInteger(decoded.id) || decoded.id <= 0) {
            return res.status(401).json({
                success: false,
                message: "Token không hợp lệ."
            });
        }

        const user = await authModel.findUserById(decoded.id);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Tài khoản không tồn tại."
            });
        }

        if (user.account_status === "locked") {
            return res.status(403).json({
                success: false,
                code: "ACCOUNT_LOCKED",
                message: "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên."
            });
        }

        req.user = {
            id: user.id,
            full_name: user.full_name,
            email: user.email,
            role: user.role,
            account_status: user.account_status
        };

        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn."
        });
    }
};

module.exports = authMiddleware;
