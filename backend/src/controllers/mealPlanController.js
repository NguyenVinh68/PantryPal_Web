const mealPlanModel = require("../models/mealPlanModel");

// Kiểm tra dữ liệu thực đơn
const validateMealPlan = (data) => {
    if (!data.plan_name || !data.plan_name.trim()) {
        return "Tên thực đơn không được để trống.";
    }

    if (!data.start_date || !data.end_date) {
        return "Vui lòng chọn ngày bắt đầu và ngày kết thúc.";
    }

    if (data.start_date > data.end_date) {
        return "Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.";
    }

    if (data.items !== undefined && !Array.isArray(data.items)) {
        return "Danh sách món ăn không hợp lệ.";
    }

    const validMealTypes = [
        "breakfast",
        "lunch",
        "dinner",
        "snack"
    ];

    for (const item of data.items || []) {
        if (!Number.isInteger(Number(item.recipe_id)) ||
            Number(item.recipe_id) <= 0) {
            return "Món ăn phải có công thức hợp lệ.";
        }

        if (!item.planned_date ||
            item.planned_date < data.start_date ||
            item.planned_date > data.end_date) {
            return "Ngày của món ăn phải nằm trong khoảng thực đơn.";
        }

        if (!validMealTypes.includes(item.meal_type)) {
            return "Loại bữa ăn không hợp lệ.";
        }

        if (!Number.isInteger(Number(item.servings ?? 1)) ||
            Number(item.servings ?? 1) < 1) {
            return "Số khẩu phần phải là số nguyên lớn hơn 0.";
        }
    }

    return null;
};

// GET: Danh sách thực đơn
const getMealPlans = async (req, res) => {
    try {
        const userId = req.user.id;
        const plans = await mealPlanModel.getAllMealPlans(userId);

        res.status(200).json({
            success: true,
            count: plans.length,
            data: plans
        });
    } catch (error) {
        console.error("Get meal plans error:", error.message);
        res.status(500).json({
            success: false,
            message: "Không thể lấy danh sách thực đơn."
        });
    }
};

// GET: Chi tiết thực đơn
const getMealPlanDetail = async (req, res) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;

        const plan = await mealPlanModel.getMealPlanById(userId, id);

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy thực đơn."
            });
        }

        res.status(200).json({
            success: true,
            data: plan
        });
    } catch (error) {
        console.error("Get meal plan detail error:", error.message);
        res.status(500).json({
            success: false,
            message: "Không thể lấy chi tiết thực đơn."
        });
    }
};

// POST: Tạo thực đơn
const createMealPlan = async (req, res) => {
    try {
        const errorMessage = validateMealPlan(req.body);

        if (errorMessage) {
            return res.status(400).json({
                success: false,
                message: errorMessage
            });
        }

        const userId = req.user.id;
        const id = await mealPlanModel.createMealPlan(userId, req.body);

        res.status(201).json({
            success: true,
            message: "Tạo thực đơn thành công.",
            data: { id }
        });
    } catch (error) {
        console.error("Create meal plan error:", error.message);
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Không thể tạo thực đơn. Kiểm tra lại công thức món ăn."
        });
    }
};

// PUT: Cập nhật thực đơn
const updateMealPlan = async (req, res) => {
    try {
        const errorMessage = validateMealPlan(req.body);

        if (errorMessage) {
            return res.status(400).json({
                success: false,
                message: errorMessage
            });
        }

        const userId = req.user.id;
        const { id } = req.params;

        const updated = await mealPlanModel.updateMealPlan(
            userId,
            id,
            req.body
        );

        if (!updated) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy thực đơn."
            });
        }

        res.status(200).json({
            success: true,
            message: "Cập nhật thực đơn thành công."
        });
    } catch (error) {
        console.error("Update meal plan error:", error.message);
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Không thể cập nhật thực đơn. Kiểm tra lại dữ liệu."
        });
    }
};

// DELETE: Xóa thực đơn
const deleteMealPlan = async (req, res) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;

        const deleted = await mealPlanModel.deleteMealPlan(userId, id);

        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy thực đơn."
            });
        }

        res.status(200).json({
            success: true,
            message: "Xóa thực đơn thành công."
        });
    } catch (error) {
        console.error("Delete meal plan error:", error.message);
        res.status(500).json({
            success: false,
            message: "Không thể xóa thực đơn."
        });
    }
};

module.exports = {
    getMealPlans,
    getMealPlanDetail,
    createMealPlan,
    updateMealPlan,
    deleteMealPlan
};
