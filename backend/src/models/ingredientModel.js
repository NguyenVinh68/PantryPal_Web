
const db = require("../config/db");

// Lấy danh sách nguyên liệu
const getAllIngredients = async (userId) => {
    const [rows] = await db.query(
        `SELECT
            ui.id,
            ui.user_id,
            ui.ingredient_id,
            COALESCE(NULLIF(ui.custom_name, ''), i.name) AS name,
            i.category,
            ui.food_type,
            ui.quantity,
            ui.unit,
            ui.expiry_date,
            ui.storage_location,
            ui.notes
        FROM user_ingredients ui
        LEFT JOIN ingredients i
            ON ui.ingredient_id = i.id
        WHERE ui.user_id = ?
        ORDER BY ui.expiry_date ASC`,
        [userId]
    );

    return rows;
};

// Thêm nguyên liệu
const createIngredient = async (userId, data) => {
    const {
        name,
        quantity,
        unit,
        food_type,
        expiry_date,
        storage_location,
        notes
    } = data;

    const [catalogMatches] = await db.query(
        "SELECT id FROM ingredients WHERE name = ? LIMIT 1",
        [name]
    );
    const ingredientId = catalogMatches[0]?.id || null;

    const [result] = await db.query(
        `INSERT INTO user_ingredients
        (user_id, ingredient_id, custom_name, food_type, quantity, unit, expiry_date, storage_location, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            userId,
            ingredientId,
            name,
            food_type || "other",
            quantity,
            unit,
            expiry_date || null,
            storage_location || null,
            notes || null
        ]
    );

    return result.insertId;
};

// Cập nhật nguyên liệu
const updateIngredient = async (userId, id, data) => {
    const {
        name,
        quantity,
        unit,
        food_type,
        expiry_date,
        storage_location,
        notes
    } = data;

    const [catalogMatches] = await db.query(
        "SELECT id FROM ingredients WHERE name = ? LIMIT 1",
        [name]
    );
    const ingredientId = catalogMatches[0]?.id || null;

    const [result] = await db.query(
        `UPDATE user_ingredients
        SET ingredient_id = ?,
            custom_name = ?,
            food_type = ?,
            quantity = ?,
            unit = ?,
            expiry_date = ?,
            storage_location = ?,
            notes = ?
        WHERE id = ? AND user_id = ?`,
        [
            ingredientId,
            name,
            food_type || "other",
            quantity,
            unit,
            expiry_date || null,
            storage_location || null,
            notes || null,
            id,
            userId
        ]
    );

    return result.affectedRows;
};

// Xóa nguyên liệu
const deleteIngredient = async (userId, id) => {
    const [result] = await db.query(
        `DELETE FROM user_ingredients
        WHERE id = ? AND user_id = ?`,
        [id, userId]
    );

    return result.affectedRows;
};
// Lấy danh sách nguyên liệu có sẵn
const getIngredientCatalog = async () => {
    const [rows] = await db.query(
        `SELECT id, name, category, default_unit, description
        FROM ingredients
        ORDER BY name ASC`
    );

    return rows;
};
// Export các hàm
module.exports = {
    getAllIngredients,
    getIngredientCatalog,
    createIngredient,
    updateIngredient,
    deleteIngredient
};
