
const express = require("express");
const router = express.Router();

const shoppingListController = require("../controllers/shoppingListController");
const authMiddleware = require("../middleware/authMiddleware");

// Tất cả API danh sách mua sắm yêu cầu JWT hợp lệ
router.use(authMiddleware);

// Tạo danh sách mua sắm từ thực đơn
router.post(
    "/from-meal-plan/:mealPlanId",
    shoppingListController.createShoppingListFromMealPlan
);

// Lấy danh sách mua sắm
router.get("/", shoppingListController.getShoppingLists);

// Lấy chi tiết danh sách
router.get("/:id", shoppingListController.getShoppingListDetail);

// Tạo danh sách mua sắm
router.post("/", shoppingListController.createShoppingList);

// Cập nhật danh sách mua sắm
router.put("/:id", shoppingListController.updateShoppingList);

// Cập nhật trạng thái nguyên liệu đã mua
router.patch(
    "/:id/items/:itemId",
    shoppingListController.updateShoppingListItemStatus
);

// Xóa danh sách mua sắm
router.delete("/:id", shoppingListController.deleteShoppingList);

module.exports = router;
