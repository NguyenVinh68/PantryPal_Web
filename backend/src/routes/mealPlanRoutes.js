
const express = require("express");
const router = express.Router();

const mealPlanController = require("../controllers/mealPlanController");
const authMiddleware = require("../middleware/authMiddleware");

// Tất cả API thực đơn yêu cầu JWT hợp lệ
router.use(authMiddleware);

// Danh sách thực đơn
router.get("/", mealPlanController.getMealPlans);

// Chi tiết thực đơn
router.get("/:id", mealPlanController.getMealPlanDetail);

// Tạo thực đơn
router.post("/", mealPlanController.createMealPlan);

// Cập nhật thực đơn
router.put("/:id", mealPlanController.updateMealPlan);

// Xóa thực đơn
router.delete("/:id", mealPlanController.deleteMealPlan);

module.exports = router;
