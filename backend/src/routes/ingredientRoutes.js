
const express = require("express");
const router = express.Router();

const ingredientController = require("../controllers/ingredientController");
const authMiddleware = require("../middleware/authMiddleware");

// Tất cả API trong route này yêu cầu JWT hợp lệ
router.use(authMiddleware);

// Danh mục nguyên liệu có sẵn
router.get("/catalog", ingredientController.getIngredientCatalog);

// Danh sách nguyên liệu trong kho
router.get("/", ingredientController.getIngredients);

// Thêm nguyên liệu
router.post("/", ingredientController.createIngredient);

// Cập nhật nguyên liệu
router.put("/:id", ingredientController.updateIngredient);

// Xóa nguyên liệu
router.delete("/:id", ingredientController.deleteIngredient);

module.exports = router;
