const express = require("express");
const router = express.Router();

const recipeController = require("../controllers/recipeController");
const authMiddleware = require("../middleware/authMiddleware");

router.use(authMiddleware);

// Gợi ý món ăn và công thức của bạn bè - đặt trước /:id
router.get("/suggestions", recipeController.getRecipeSuggestions);
router.get("/friends", recipeController.getFriendRecipes);

// Danh sách công thức cá nhân
router.get("/", recipeController.getRecipes);

// Chi tiết công thức cá nhân hoặc công thức bạn bè chia sẻ
router.get("/:id", recipeController.getRecipeDetail);

// Thêm công thức cá nhân
router.post("/", recipeController.createRecipe);

// Cập nhật công thức cá nhân
router.put("/:id", recipeController.updateRecipe);

// Xóa công thức cá nhân
router.delete("/:id", recipeController.deleteRecipe);

// Chia sẻ & thu hồi chia sẻ công thức
router.post("/:id/share", recipeController.shareRecipe);
router.post("/:id/withdraw", recipeController.withdrawRecipe);

// Lưu công thức bạn bè chia sẻ thành bản sao độc lập
router.post("/:id/save", recipeController.saveRecipeCopy);

module.exports = router;
