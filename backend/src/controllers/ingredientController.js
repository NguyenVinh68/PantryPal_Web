const ingredientModel = require("../models/ingredientModel");

function validateIngredientPayload(body) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const unit = typeof body.unit === "string" ? body.unit.trim() : "";
    const storageLocation = typeof body.storage_location === "string"
        ? body.storage_location.trim()
        : "";
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";
    const quantity = Number(body.quantity);
    const expiryDate = body.expiry_date || null;
    const validFoodTypes = new Set([
        "meat", "seafood", "vegetable", "fruit", "dairy", "grain", "spice", "other"
    ]);
    const foodType = body.food_type || "other";

    if (name.length < 2 || name.length > 100) {
        return { error: "Tên nguyên liệu cần có từ 2 đến 100 ký tự" };
    }

    if (body.quantity === undefined || !Number.isFinite(quantity) || quantity <= 0 || quantity > 99999999.99) {
        return { error: "Số lượng phải lớn hơn 0 và không vượt quá 99.999.999,99" };
    }

    if (Math.abs(quantity * 100 - Math.round(quantity * 100)) > 0.000001) {
        return { error: "Số lượng chỉ được có tối đa 2 chữ số thập phân" };
    }

    if (!unit || unit.length > 30) {
        return { error: "Đơn vị cần có từ 1 đến 30 ký tự" };
    }

    if (storageLocation.length > 50 || notes.length > 2000) {
        return { error: "Vị trí tối đa 50 ký tự, ghi chú tối đa 2.000 ký tự" };
    }

    if (!validFoodTypes.has(foodType)) {
        return { error: "Loại thực phẩm không hợp lệ" };
    }

    if (expiryDate !== null) {
        const date = typeof expiryDate === "string"
            ? new Date(`${expiryDate}T00:00:00.000Z`)
            : new Date(NaN);

        if (!/^\d{4}-\d{2}-\d{2}$/.test(expiryDate) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== expiryDate) {
            return { error: "Hạn sử dụng không đúng định dạng ngày" };
        }
    }

    return {
        data: {
            name,
            food_type: foodType,
            quantity,
            unit,
            expiry_date: expiryDate,
            storage_location: storageLocation,
            notes
        }
    };
}

// Lấy danh sách nguyên liệu
const getIngredients = async (req, res) => {
    try {
        const userId = req.user.id;

        const ingredients = await ingredientModel.getAllIngredients(userId);

        res.status(200).json({
            success: true,
            count: ingredients.length,
            data: ingredients
        });
    } catch (error) {
        console.error("Get ingredients error:", error.message);

        res.status(500).json({
            success: false,
            message: "Không thể lấy danh sách nguyên liệu"
        });
    }
};

// Thêm nguyên liệu
const createIngredient = async (req, res) => {
    try {
        const userId = req.user.id;
        const validation = validateIngredientPayload(req.body || {});

        if (validation.error) {
            return res.status(400).json({
                success: false,
                message: validation.error
            });
        }

        const newId = await ingredientModel.createIngredient(userId, validation.data);

        res.status(201).json({
            success: true,
            message: "Thêm nguyên liệu thành công",
            data: { id: newId }
        });
    } catch (error) {
        console.error("Create ingredient error:", error.message);

        res.status(500).json({
            success: false,
            message: "Không thể thêm nguyên liệu"
        });
    }
};

// Cập nhật nguyên liệu
const updateIngredient = async (req, res) => {
    try {
        const userId = req.user.id;
        const ingredientId = req.params.id;
        const validation = validateIngredientPayload(req.body || {});

        if (validation.error) {
            return res.status(400).json({
                success: false,
                message: validation.error
            });
        }

        const updated = await ingredientModel.updateIngredient(
            userId,
            ingredientId,
            validation.data
        );

        if (updated === 0) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy nguyên liệu"
            });
        }

        res.status(200).json({
            success: true,
            message: "Cập nhật nguyên liệu thành công"
        });
    } catch (error) {
        console.error("Update ingredient error:", error.message);

        res.status(500).json({
            success: false,
            message: "Không thể cập nhật nguyên liệu"
        });
    }
};
// Xóa nguyên liệu
const deleteIngredient = async (req, res) => {
    try {
        const userId = req.user.id;
        const ingredientId = req.params.id;

        const deleted = await ingredientModel.deleteIngredient(
            userId,
            ingredientId
        );

        if (deleted === 0) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy nguyên liệu"
            });
        }

        res.status(200).json({
            success: true,
            message: "Xóa nguyên liệu thành công"
        });
    } catch (error) {
        console.error("Delete ingredient error:", error.message);

        res.status(500).json({
            success: false,
            message: "Không thể xóa nguyên liệu"
        });
    }
};
// Lấy danh mục nguyên liệu có sẵn
const getIngredientCatalog = async (req, res) => {
    try {
        const ingredients = await ingredientModel.getIngredientCatalog();

        res.status(200).json({
            success: true,
            count: ingredients.length,
            data: ingredients
        });
    } catch (error) {
        console.error("Get ingredient catalog error:", error.message);

        res.status(500).json({
            success: false,
            message: "Không thể lấy danh mục nguyên liệu"
        });
    }
};
// Export Controller
module.exports = {
    getIngredients,
    getIngredientCatalog,
    createIngredient,
    updateIngredient,
    deleteIngredient
};
