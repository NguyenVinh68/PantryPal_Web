const shoppingListModel = require("../models/shoppingListModel");

// Kiểm tra dữ liệu danh sách mua sắm
function validateShoppingList(data) {
    if (!data.list_name || !data.list_name.trim()) {
        return "Tên danh sách mua sắm không được để trống.";
    }

    if (data.list_name.length > 100) {
        return "Tên danh sách không được vượt quá 100 ký tự.";
    }

    if (
        data.status !== undefined &&
        !["active", "completed"].includes(data.status)
    ) {
        return "Trạng thái danh sách không hợp lệ.";
    }

    if (data.items !== undefined && !Array.isArray(data.items)) {
        return "Danh sách nguyên liệu phải là một mảng.";
    }

    const foodTypes = new Set([
        "meat", "seafood", "vegetable", "fruit", "dairy", "grain", "spice", "other"
    ]);
    const seenNames = new Set();
    for (const item of data.items || []) {
        const name = String(item.name || item.ingredient_name || "").trim();
        if (!name || name.length > 100) {
            return "Tên nguyên liệu phải có từ 1 đến 100 ký tự.";
        }
        const normalizedName = name.toLocaleLowerCase("vi");
        if (seenNames.has(normalizedName)) {
            return "Không được thêm trùng nguyên liệu trong một danh sách.";
        }
        seenNames.add(normalizedName);

        const ingredientId = item.ingredient_id === null || item.ingredient_id === undefined || item.ingredient_id === ""
            ? null
            : Number(item.ingredient_id);
        if (ingredientId !== null && (!Number.isInteger(ingredientId) || ingredientId <= 0)) {
            return "ID nguyên liệu không hợp lệ.";
        }
        if (!foodTypes.has(item.food_type || "other")) {
            return "Loại thực phẩm không hợp lệ.";
        }
        if (String(item.notes || "").length > 255) {
            return "Ghi chú nguyên liệu không được vượt quá 255 ký tự.";
        }

        if (
            item.quantity === undefined ||
            !Number.isFinite(Number(item.quantity)) ||
            Number(item.quantity) < 0
        ) {
            return "Số lượng nguyên liệu phải là số không âm.";
        }

        if (!item.unit || !item.unit.trim()) {
            return "Đơn vị nguyên liệu không được để trống.";
        }

        if (
            item.is_purchased !== undefined &&
            typeof item.is_purchased !== "boolean" &&
            ![0, 1].includes(item.is_purchased)
        ) {
            return "Trạng thái mua nguyên liệu không hợp lệ.";
        }
    }

    return null;
}

// Lấy tất cả danh sách mua sắm
async function getShoppingLists(req, res) {
    try {
        const userId = req.user.id;

        const data = await shoppingListModel.getAllShoppingLists(userId);

        res.status(200).json({
            success: true,
            count: data.length,
            data
        });
    } catch (error) {
        console.error("Get shopping lists error:", error);

        res.status(500).json({
            success: false,
            message: "Không thể lấy danh sách mua sắm."
        });
    }
}

// Lấy chi tiết danh sách mua sắm
async function getShoppingListDetail(req, res) {
    try {
        const userId = req.user.id;
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "ID danh sách không hợp lệ."
            });
        }

        const data = await shoppingListModel.getShoppingListById(userId, id);

        if (!data) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy danh sách mua sắm."
            });
        }

        res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        console.error("Get shopping list detail error:", error);

        res.status(500).json({
            success: false,
            message: "Không thể lấy chi tiết danh sách mua sắm."
        });
    }
}

// Tạo danh sách mua sắm
async function createShoppingList(req, res) {
    try {
        const errorMessage = validateShoppingList(req.body);

        if (errorMessage) {
            return res.status(400).json({
                success: false,
                message: errorMessage
            });
        }

        const userId = req.user.id;

        const id = await shoppingListModel.createShoppingList(
            userId,
            req.body
        );

        res.status(201).json({
            success: true,
            message: "Tạo danh sách mua sắm thành công.",
            data: { id }
        });
    } catch (error) {
        console.error("Create shopping list error:", error);

        res.status(500).json({
            success: false,
            message: "Không thể tạo danh sách mua sắm."
        });
    }
}

// Cập nhật danh sách mua sắm
async function updateShoppingList(req, res) {
    try {
        const errorMessage = validateShoppingList(req.body);

        if (errorMessage) {
            return res.status(400).json({
                success: false,
                message: errorMessage
            });
        }

        const userId = req.user.id;
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "ID danh sách không hợp lệ."
            });
        }

        const success = await shoppingListModel.updateShoppingList(
            userId,
            id,
            req.body
        );

        if (!success) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy danh sách mua sắm."
            });
        }

        res.status(200).json({
            success: true,
            message: "Cập nhật danh sách mua sắm thành công."
        });
    } catch (error) {
        console.error("Update shopping list error:", error);

        res.status(500).json({
            success: false,
            message: "Không thể cập nhật danh sách mua sắm."
        });
    }
}

// Đánh dấu nguyên liệu đã mua hoặc chưa mua
async function updateShoppingListItemStatus(req, res) {
    try {
        const userId = req.user.id;
        const listId = Number(req.params.id);
        const itemId = Number(req.params.itemId);
        const { is_purchased } = req.body;

        if (
            !Number.isInteger(listId) ||
            listId <= 0 ||
            !Number.isInteger(itemId) ||
            itemId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "ID không hợp lệ."
            });
        }

        if (typeof is_purchased !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "is_purchased phải là true hoặc false."
            });
        }

        const success = await shoppingListModel.updateShoppingListItemStatus(
            userId,
            listId,
            itemId,
            is_purchased
        );

        if (!success) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy nguyên liệu trong danh sách."
            });
        }

        res.status(200).json({
            success: true,
            message: "Cập nhật trạng thái mua nguyên liệu thành công."
        });
    } catch (error) {
        console.error("Update shopping item status error:", error);

        res.status(500).json({
            success: false,
            message: "Không thể cập nhật trạng thái nguyên liệu."
        });
    }
}

// Xóa danh sách mua sắm
async function deleteShoppingList(req, res) {
    try {
        const userId = req.user.id;
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "ID danh sách không hợp lệ."
            });
        }

        const success = await shoppingListModel.deleteShoppingList(userId, id);

        if (!success) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy danh sách mua sắm."
            });
        }

        res.status(200).json({
            success: true,
            message: "Xóa danh sách mua sắm thành công."
        });
    } catch (error) {
        console.error("Delete shopping list error:", error);

        res.status(500).json({
            success: false,
            message: "Không thể xóa danh sách mua sắm."
        });
    }
}

// Tạo danh sách mua sắm từ thực đơn
async function createShoppingListFromMealPlan(req, res) {
    try {
        const userId = req.user.id;
        const mealPlanId = Number(req.params.mealPlanId);
        const { list_name } = req.body;

        if (!Number.isInteger(mealPlanId) || mealPlanId <= 0) {
            return res.status(400).json({
                success: false,
                message: "ID thực đơn không hợp lệ."
            });
        }

        if (
            list_name !== undefined &&
            (typeof list_name !== "string" ||
                !list_name.trim() ||
                list_name.trim().length > 100)
        ) {
            return res.status(400).json({
                success: false,
                message: "Tên danh sách phải từ 1 đến 100 ký tự."
            });
        }

        const data = await shoppingListModel.createShoppingListFromMealPlan(
            userId,
            mealPlanId,
            list_name ? list_name.trim() : null
        );

        if (!data) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy thực đơn."
            });
        }

        return res.status(201).json({
            success: true,
            message: "Tạo danh sách mua sắm từ thực đơn thành công.",
            data
        });
    } catch (error) {
        console.error("Create shopping list from meal plan error:", error);

        return res.status(500).json({
            success: false,
            message: "Không thể tạo danh sách mua sắm từ thực đơn."
        });
    }
}

module.exports = {
    getShoppingLists,
    getShoppingListDetail,
    createShoppingList,
    updateShoppingList,
    updateShoppingListItemStatus,
    deleteShoppingList,
    createShoppingListFromMealPlan
};
