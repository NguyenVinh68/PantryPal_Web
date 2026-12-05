
const db = require("../config/db");

const normalizeIngredientName = (name) => String(name || "").trim().toLocaleLowerCase("vi");

// Lấy tất cả danh sách mua sắm của người dùng
async function getAllShoppingLists(userId) {
    const [rows] = await db.query(
        `SELECT
            sl.id AS list_id,
            sl.list_name,
            sl.status,
            sl.created_at,
            sli.id AS item_id,
            sli.ingredient_id,
            COALESCE(NULLIF(sli.custom_name, ''), i.name) AS ingredient_name,
            sli.food_type,
            sli.quantity,
            sli.unit,
            sli.is_purchased,
            sli.notes
        FROM shopping_lists sl
        LEFT JOIN shopping_list_items sli
            ON sl.id = sli.shopping_list_id
        LEFT JOIN ingredients i
            ON sli.ingredient_id = i.id
        WHERE sl.user_id = ?
        ORDER BY sl.created_at DESC, sli.id ASC`,
        [userId]
    );

    const lists = new Map();

    for (const row of rows) {
        if (!lists.has(row.list_id)) {
            lists.set(row.list_id, {
                id: row.list_id,
                list_name: row.list_name,
                status: row.status,
                created_at: row.created_at,
                items: []
            });
        }

        if (row.item_id !== null) {
            lists.get(row.list_id).items.push({
                id: row.item_id,
                ingredient_id: row.ingredient_id,
                ingredient_name: row.ingredient_name,
                food_type: row.food_type || "other",
                quantity: row.quantity,
                unit: row.unit,
                is_purchased: row.is_purchased,
                notes: row.notes
            });
        }
    }

    return Array.from(lists.values());
}

// Lấy chi tiết một danh sách mua sắm
async function getShoppingListById(userId, id) {
    const [rows] = await db.query(
        `SELECT
            sl.id AS list_id,
            sl.list_name,
            sl.status,
            sl.created_at,
            sli.id AS item_id,
            sli.ingredient_id,
            COALESCE(NULLIF(sli.custom_name, ''), i.name) AS ingredient_name,
            sli.food_type,
            sli.quantity,
            sli.unit,
            sli.is_purchased,
            sli.notes
        FROM shopping_lists sl
        LEFT JOIN shopping_list_items sli
            ON sl.id = sli.shopping_list_id
        LEFT JOIN ingredients i
            ON sli.ingredient_id = i.id
        WHERE sl.id = ? AND sl.user_id = ?
        ORDER BY sli.id ASC`,
        [id, userId]
    );

    if (rows.length === 0) {
        return null;
    }

    const list = {
        id: rows[0].list_id,
        list_name: rows[0].list_name,
        status: rows[0].status,
        created_at: rows[0].created_at,
        items: []
    };

    for (const row of rows) {
        if (row.item_id !== null) {
            list.items.push({
                id: row.item_id,
                ingredient_id: row.ingredient_id,
                ingredient_name: row.ingredient_name,
                food_type: row.food_type || "other",
                quantity: row.quantity,
                unit: row.unit,
                is_purchased: row.is_purchased,
                notes: row.notes
            });
        }
    }

    return list;
}

// Tạo danh sách mua sắm
async function createShoppingList(userId, data) {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [result] = await connection.query(
            `INSERT INTO shopping_lists (user_id, list_name, status)
             VALUES (?, ?, ?)`,
            [userId, data.list_name, data.status || "active"]
        );

        const listId = result.insertId;

        for (const item of data.items || []) {
            await connection.query(
                `INSERT INTO shopping_list_items
                    (shopping_list_id, ingredient_id, custom_name, food_type, quantity, unit, is_purchased, notes)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    listId,
                    item.ingredient_id || null,
                    item.ingredient_id ? null : String(item.name || item.ingredient_name || item.custom_name || "").trim(),
                    item.food_type || "other",
                    item.quantity,
                    item.unit,
                    item.is_purchased ? 1 : 0,
                    item.notes || null
                ]
            );
        }

        await connection.commit();

        return listId;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

// Cập nhật danh sách mua sắm
async function updateShoppingList(userId, id, data) {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [lists] = await connection.query(
            `SELECT id FROM shopping_lists
             WHERE id = ? AND user_id = ?`,
            [id, userId]
        );

        if (lists.length === 0) {
            await connection.rollback();
            return false;
        }

        await connection.query(
            `UPDATE shopping_lists
             SET list_name = ?, status = ?
             WHERE id = ? AND user_id = ?`,
            [data.list_name, data.status || "active", id, userId]
        );

        await connection.query(
    `DELETE FROM shopping_list_items
     WHERE shopping_list_id = ?
     AND EXISTS (
         SELECT 1
         FROM shopping_lists
         WHERE shopping_lists.id = shopping_list_items.shopping_list_id
         AND shopping_lists.user_id = ?
     )`,
    [id, userId]
);

        for (const item of data.items || []) {
            await connection.query(
                `INSERT INTO shopping_list_items
                    (shopping_list_id, ingredient_id, custom_name, food_type, quantity, unit, is_purchased, notes)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    id,
                    item.ingredient_id || null,
                    item.ingredient_id ? null : String(item.name || item.ingredient_name || item.custom_name || "").trim(),
                    item.food_type || "other",
                    item.quantity,
                    item.unit,
                    item.is_purchased ? 1 : 0,
                    item.notes || null
                ]
            );
        }

        await connection.commit();
        return true;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

// Đánh dấu nguyên liệu đã mua hoặc chưa mua
async function updateShoppingListItemStatus(userId, listId, itemId, isPurchased) {
    const [result] = await db.query(
        `UPDATE shopping_list_items sli
         INNER JOIN shopping_lists sl
            ON sli.shopping_list_id = sl.id
         SET sli.is_purchased = ?
         WHERE sli.id = ?
            AND sli.shopping_list_id = ?
            AND sl.user_id = ?`,
        [isPurchased ? 1 : 0, itemId, listId, userId]
    );

    return result.affectedRows > 0;
}

// Xóa danh sách mua sắm
async function deleteShoppingList(userId, id) {
    const [result] = await db.query(
        `DELETE FROM shopping_lists
         WHERE id = ? AND user_id = ?`,
        [id, userId]
    );

    return result.affectedRows > 0;
}

// Chuẩn hóa đơn vị
function normalizeShoppingUnit(unit) {
    return String(unit || "").trim().toLowerCase();
}

// Quy đổi về đơn vị cơ sở
function toBaseShoppingUnit(quantity, unit) {
    const normalized = normalizeShoppingUnit(unit);

    const conversions = {
        kg: { base: "g", factor: 1000 },
        g: { base: "g", factor: 1 },
        mg: { base: "g", factor: 0.001 },
        l: { base: "ml", factor: 1000 },
        ml: { base: "ml", factor: 1 }
    };

    if (conversions[normalized]) {
        return {
            quantity: Number(quantity) * conversions[normalized].factor,
            unit: conversions[normalized].base
        };
    }

    return {
        quantity: Number(quantity),
        unit: normalized
    };
}

// Quy đổi từ đơn vị cơ sở về đơn vị ban đầu
function fromBaseShoppingUnit(quantity, unit) {
    const normalized = normalizeShoppingUnit(unit);

    if (normalized === "kg" || normalized === "l") {
        return quantity / 1000;
    }

    if (normalized === "mg") {
        return quantity / 0.001;
    }

    return quantity;
}

// Tạo danh sách mua sắm từ thực đơn
async function createShoppingListFromMealPlan(userId, mealPlanId, listName) {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        // Kiểm tra thực đơn có thuộc người dùng không
        const [plans] = await connection.query(
            `SELECT id, plan_name
             FROM meal_plans
             WHERE id = ? AND user_id = ?`,
            [mealPlanId, userId]
        );

        if (plans.length === 0) {
            await connection.rollback();
            return null;
        }

        // Lấy nguyên liệu cần thiết từ các món trong thực đơn
        const [requiredRows] = await connection.query(
            `SELECT
                mpi.recipe_id,
                mpi.servings AS planned_servings,
                r.servings AS recipe_servings,
                ri.ingredient_id,
                ri.user_ingredient_id,
                COALESCE(NULLIF(pantry_item.custom_name, ''), i.name, ri.custom_name) AS ingredient_name,
                COALESCE(pantry_item.food_type, 'other') AS food_type,
                ri.quantity,
                ri.unit
             FROM meal_plan_items mpi
             INNER JOIN recipes r
                ON mpi.recipe_id = r.id
             INNER JOIN recipe_ingredients ri
                ON r.id = ri.recipe_id
             LEFT JOIN user_ingredients pantry_item
                ON pantry_item.id = ri.user_ingredient_id
             LEFT JOIN ingredients i
                ON ri.ingredient_id = i.id
             WHERE mpi.meal_plan_id = ?
                AND ri.is_optional = 0`,
            [mealPlanId]
        );

        // Lấy nguyên liệu hiện có trong kho
        const [inventoryRows] = await connection.query(
            `SELECT
                ui.ingredient_id,
                COALESCE(NULLIF(ui.custom_name, ''), i.name) AS ingredient_name,
                ui.quantity,
                ui.unit
             FROM user_ingredients ui
             LEFT JOIN ingredients i ON i.id = ui.ingredient_id
             WHERE ui.user_id = ?`,
            [userId]
        );

        // Tổng hợp nguyên liệu cần thiết
        const requiredMap = new Map();
        const warnings = [];

        for (const item of requiredRows) {
            if (item.quantity === null || item.quantity === undefined) {
                warnings.push(
                    `Không thể tính số lượng ${item.ingredient_name} vì công thức chưa có định lượng.`
                );
                continue;
            }

            const recipeServings = Number(item.recipe_servings) || 1;
            const plannedServings = Number(item.planned_servings) || 1;

            const scaledQuantity =
                Number(item.quantity) * plannedServings / recipeServings;

            const converted = toBaseShoppingUnit(
                scaledQuantity,
                item.unit
            );

            const key = `${normalizeIngredientName(item.ingredient_name)}_${converted.unit}`;

            if (!requiredMap.has(key)) {
                requiredMap.set(key, {
                    ingredient_id: item.ingredient_id,
                    ingredient_name: item.ingredient_name,
                    food_type: item.food_type || "other",
                    custom_name: item.ingredient_id === null ? item.ingredient_name : null,
                    quantity: 0,
                    base_unit: converted.unit,
                    original_unit: item.unit
                });
            }

            requiredMap.get(key).quantity += converted.quantity;
        }

        // Tổng hợp lượng nguyên liệu đang có trong kho
        const stockMap = new Map();

        for (const item of inventoryRows) {
            const converted = toBaseShoppingUnit(
                item.quantity,
                item.unit
            );

            const key = `${normalizeIngredientName(item.ingredient_name)}_${converted.unit}`;

            stockMap.set(
                key,
                (stockMap.get(key) || 0) + converted.quantity
            );
        }

        // Tính lượng nguyên liệu còn thiếu
        const missingItems = [];

        for (const [key, item] of requiredMap) {
            const availableQuantity = stockMap.get(key) || 0;

            const missingBaseQuantity =
                item.quantity - availableQuantity;

            if (missingBaseQuantity <= 0) {
                continue;
            }

            const missingQuantity = fromBaseShoppingUnit(
                missingBaseQuantity,
                item.original_unit
            );

            missingItems.push({
                ingredient_id: item.ingredient_id,
                ingredient_name: item.ingredient_name,
                custom_name: item.custom_name,
                food_type: item.food_type,
                quantity: Number(missingQuantity.toFixed(2)),
                unit: item.original_unit
            });
        }

        // Tạo danh sách mua sắm
        const finalListName = listName ||
            `Mua sắm - ${plans[0].plan_name}`;

        const [listResult] = await connection.query(
            `INSERT INTO shopping_lists
                (user_id, list_name, status)
             VALUES (?, ?, 'active')`,
            [userId, finalListName]
        );

        const listId = listResult.insertId;

        // Thêm các nguyên liệu còn thiếu
        for (const item of missingItems) {
            await connection.query(
                `INSERT INTO shopping_list_items
                    (shopping_list_id, ingredient_id, custom_name, food_type, quantity, unit, is_purchased)
                 VALUES (?, ?, ?, ?, ?, ?, 0)`,
                [
                    listId,
                    item.ingredient_id,
                    item.custom_name,
                    item.food_type || "other",
                    item.quantity,
                    item.unit
                ]
            );
        }

        await connection.commit();

        return {
            id: listId,
            list_name: finalListName,
            total_items: missingItems.length,
            items: missingItems,
            warnings
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}
module.exports = {
    getAllShoppingLists,
    getShoppingListById,
    createShoppingList,
    updateShoppingList,
    updateShoppingListItemStatus,
    deleteShoppingList,
    createShoppingListFromMealPlan
};
