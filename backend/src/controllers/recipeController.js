const recipeModel = require("../models/recipeModel");

// Kiểm tra dữ liệu công thức
const validateRecipe = (data) => {
    if (!data.title || !String(data.title).trim()) {
        return "Tên công thức không được để trống.";
    }

    if (String(data.title).trim().length > 150) {
        return "Tên công thức không được vượt quá 150 ký tự.";
    }

    if (!data.instructions || !String(data.instructions).trim()) {
        return "Hướng dẫn nấu ăn không được để trống.";
    }

    if (!Array.isArray(data.ingredients) || data.ingredients.length === 0) {
        return "Công thức phải có ít nhất một nguyên liệu.";
    }

    const prepTime = Number(data.prep_time_minutes ?? 0);
    const cookTime = Number(data.cook_time_minutes ?? 0);
    const servings = Number(data.servings ?? 1);

    if (!Number.isInteger(prepTime) || prepTime < 0) {
        return "Thời gian chuẩn bị không hợp lệ.";
    }

    if (!Number.isInteger(cookTime) || cookTime < 0) {
        return "Thời gian nấu không hợp lệ.";
    }

    if (!Number.isInteger(servings) || servings < 1) {
        return "Số khẩu phần phải lớn hơn 0.";
    }

    const seenPantryIngredientIds = new Set();
    for (const item of data.ingredients) {
        const pantryIngredientId = Number(item.user_ingredient_id);
        if (!Number.isInteger(pantryIngredientId) || pantryIngredientId <= 0) {
            return "Hãy chọn nguyên liệu đang có trong kho.";
        }
        if (seenPantryIngredientIds.has(pantryIngredientId)) {
            return "Không được chọn trùng nguyên liệu trong một công thức.";
        }
        seenPantryIngredientIds.add(pantryIngredientId);

        if (String(item.notes || "").length > 255) {
            return "Ghi chú nguyên liệu không được vượt quá 255 ký tự.";
        }

        if (
            item.quantity !== null &&
            item.quantity !== undefined &&
            item.quantity !== "" &&
            (!Number.isFinite(Number(item.quantity)) || Number(item.quantity) < 0)
        ) {
            return "Số lượng nguyên liệu không hợp lệ.";
        }
    }

    return null;
};

// GET: Danh sách công thức cá nhân của người dùng
const getRecipes = async (req, res) => {
    try {
        const recipes = await recipeModel.getAllRecipes(req.user.id);

        res.status(200).json({
            success: true,
            count: recipes.length,
            data: recipes
        });
    } catch (error) {
        console.error("Get recipes error:", error.message);

        res.status(500).json({
            success: false,
            message: "Không thể lấy danh sách công thức."
        });
    }
};

// GET: Công thức được bạn bè chia sẻ
const getFriendRecipes = async (req, res) => {
    try {
        const search = req.query.search || req.query.q || "";
        const ingredientId = req.query.ingredient_id || null;

        const recipes = await recipeModel.getFriendRecipes(req.user.id, {
            search,
            ingredientId
        });

        res.status(200).json({
            success: true,
            count: recipes.length,
            data: recipes
        });
    } catch (error) {
        console.error("Get friend recipes error:", error.message);

        res.status(500).json({
            success: false,
            message: "Không thể lấy danh sách công thức bạn bè."
        });
    }
};

// GET: Chi tiết công thức (chủ sở hữu hoặc bạn bè được chia sẻ)
const getRecipeDetail = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "ID công thức không hợp lệ."
            });
        }

        const recipe = await recipeModel.getRecipeById(id, req.user);

        if (!recipe) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy công thức."
            });
        }

        res.status(200).json({
            success: true,
            data: recipe
        });
    } catch (error) {
        console.error("Get recipe detail error:", error.message);

        res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Không thể lấy chi tiết công thức."
        });
    }
};

// POST: Thêm công thức cá nhân
const createRecipe = async (req, res) => {
    try {
        const validationError = validateRecipe(req.body);

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError
            });
        }

        const id = await recipeModel.createRecipe(req.user.id, req.body);

        res.status(201).json({
            success: true,
            message: "Thêm công thức thành công.",
            data: { id }
        });
    } catch (error) {
        console.error("Create recipe error:", error.message);

        res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode === 409
                ? error.message
                : "Không thể thêm công thức."
        });
    }
};

// PUT: Cập nhật công thức cá nhân
const updateRecipe = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "ID công thức không hợp lệ."
            });
        }

        const validationError = validateRecipe(req.body);

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError
            });
        }

        const updated = await recipeModel.updateRecipe(req.user.id, id, req.body);

        if (!updated) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy công thức."
            });
        }

        res.status(200).json({
            success: true,
            message: "Cập nhật công thức thành công."
        });
    } catch (error) {
        console.error("Update recipe error:", error.message);

        res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Không thể cập nhật công thức."
        });
    }
};

// DELETE: Xóa công thức cá nhân
const deleteRecipe = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "ID công thức không hợp lệ."
            });
        }

        const deleted = await recipeModel.deleteRecipe(req.user.id, id);

        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy công thức."
            });
        }

        res.status(200).json({
            success: true,
            message: "Xóa công thức thành công."
        });
    } catch (error) {
        console.error("Delete recipe error:", error.message);

        if (
            error.code === "ER_ROW_IS_REFERENCED_2" ||
            error.errno === 1451
        ) {
            return res.status(409).json({
                success: false,
                message: "Không thể xóa công thức này vì đang được sử dụng trong thực đơn. Hãy xóa món ăn khỏi thực đơn trước."
            });
        }

        res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Không thể xóa công thức."
        });
    }
};

// POST: Chia sẻ công thức với bạn bè
const shareRecipe = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "ID công thức không hợp lệ."
            });
        }

        const result = await recipeModel.submitRecipeForShare(req.user.id, id);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy công thức."
            });
        }

        res.status(200).json({
            success: true,
            message: result.share_status === "friends"
                ? "Công thức đã được chia sẻ với bạn bè."
                : "Công thức đang ở chế độ riêng tư.",
            data: result
        });
    } catch (error) {
        console.error("Share recipe error:", error.message);

        res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Không thể chia sẻ công thức với bạn bè."
        });
    }
};

// POST: Thu hồi chia sẻ về trạng thái riêng tư
const withdrawRecipe = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "ID công thức không hợp lệ."
            });
        }

        const result = await recipeModel.withdrawRecipeShare(req.user.id, id);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy công thức."
            });
        }

        res.status(200).json({
            success: true,
            message: "Đã đưa công thức về chế độ riêng tư.",
            data: result
        });
    } catch (error) {
        console.error("Withdraw recipe error:", error.message);

        res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Không thể thu hồi chia sẻ công thức."
        });
    }
};

// POST: Lưu công thức bạn bè chia sẻ thành bản sao độc lập
const saveRecipeCopy = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "ID công thức không hợp lệ."
            });
        }

        const forceDuplicate = Boolean(req.body?.force_duplicate);
        const result = await recipeModel.saveFriendRecipeAsCopy(req.user.id, id, {
            forceDuplicate
        });

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy công thức."
            });
        }

        res.status(201).json({
            success: true,
            message: "Đã lưu công thức thành bản sao độc lập vào tài khoản của bạn.",
            data: result
        });
    } catch (error) {
        console.error("Save recipe copy error:", error.message);

        res.status(error.statusCode || 500).json({
            success: false,
            code: error.code || undefined,
            existing_recipe_id: error.existingRecipeId || undefined,
            message: error.statusCode
                ? error.message
                : "Không thể lưu bản sao công thức."
        });
    }
};

// GET: Gợi ý món ăn dựa trên nguyên liệu trong kho
const getRecipeSuggestions = async (req, res) => {
    try {
        const userId = req.user.id;
        const suggestions = await recipeModel.getRecipeSuggestions(userId);

        res.status(200).json({
            success: true,
            count: suggestions.length,
            data: suggestions
        });
    } catch (error) {
        console.error("Get recipe suggestions error:", error.message);

        res.status(500).json({
            success: false,
            message: "Không thể gợi ý món ăn."
        });
    }
};

module.exports = {
    getRecipes,
    getFriendRecipes,
    getRecipeDetail,
    createRecipe,
    updateRecipe,
    deleteRecipe,
    shareRecipe,
    withdrawRecipe,
    saveRecipeCopy,
    getRecipeSuggestions
};
