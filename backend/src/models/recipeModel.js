const db = require("../config/db");

const recipeIngredientNameSql = "COALESCE(NULLIF(pantry_item.custom_name, ''), i.name, ri.custom_name)";

// Lấy danh sách công thức cá nhân của người dùng
const getAllRecipes = async (userId) => {
    const [rows] = await db.query(
        `SELECT
            r.id,
            r.user_id,
            r.title,
            r.description,
            r.prep_time_minutes,
            r.cook_time_minutes,
            r.servings,
            r.share_status,
            r.source_recipe_id,
            r.source_recipe_title,
            r.source_author_name,
            r.created_at,
            r.updated_at,
            COUNT(ri.id) AS ingredient_count
        FROM recipes r
        LEFT JOIN recipe_ingredients ri
            ON r.id = ri.recipe_id
        WHERE r.user_id = ?
        GROUP BY r.id
        ORDER BY r.created_at DESC`,
        [userId]
    );

    return rows;
};

// Lấy danh sách công thức được bạn bè chia sẻ
const getFriendRecipes = async (userId, { search = "", ingredientId = null } = {}) => {
    const conditions = [
        "r.share_status = 'friends'",
        `r.user_id <> ?`,
        `EXISTS (
            SELECT 1 FROM friendships f
            WHERE f.status = 'accepted'
                AND f.user_low_id = LEAST(r.user_id, ?)
                AND f.user_high_id = GREATEST(r.user_id, ?)
        )`
    ];
    const params = [userId, userId, userId, userId, userId];

    const trimmedSearch = String(search || "").trim();
    if (trimmedSearch) {
        conditions.push("(r.title LIKE ? OR r.description LIKE ? OR u.full_name LIKE ?)");
        const pattern = `%${trimmedSearch}%`;
        params.push(pattern, pattern, pattern);
    }

    if (ingredientId && Number.isInteger(Number(ingredientId)) && Number(ingredientId) > 0) {
        conditions.push(
            `EXISTS (
                SELECT 1
                FROM recipe_ingredients ri_f
                WHERE ri_f.recipe_id = r.id AND ri_f.ingredient_id = ?
            )`
        );
        params.push(Number(ingredientId));
    }

    const [rows] = await db.query(
        `SELECT
            r.id,
            r.user_id,
            u.full_name AS author_name,
            r.title,
            r.description,
            r.prep_time_minutes,
            r.cook_time_minutes,
            r.servings,
            r.share_status,
            r.created_at,
            (r.user_id = ?) AS is_owner,
            EXISTS (
                SELECT 1
                FROM recipes copy_r
                WHERE copy_r.user_id = ? AND copy_r.source_recipe_id = r.id
            ) AS already_saved,
            (
                SELECT COUNT(*)
                FROM recipe_saves rs
                WHERE rs.source_recipe_id = r.id
            ) AS save_count,
            COUNT(ri.id) AS ingredient_count
        FROM recipes r
        INNER JOIN users u
            ON r.user_id = u.id
        LEFT JOIN recipe_ingredients ri
            ON r.id = ri.recipe_id
        WHERE ${conditions.join(" AND ")}
        GROUP BY r.id
        ORDER BY r.created_at DESC, r.id DESC`,
        params
    );

    if (rows.length === 0) {
        return [];
    }

    const recipeIds = rows.map((row) => row.id);
    const [ingredientRows] = await db.query(
        `SELECT
            ri.recipe_id,
            ri.ingredient_id,
            ri.user_ingredient_id,
            ${recipeIngredientNameSql} AS name,
            i.category,
            COALESCE(pantry_item.food_type, 'other') AS food_type,
            ri.quantity,
            ri.unit,
            ri.is_optional
        FROM recipe_ingredients ri
        LEFT JOIN user_ingredients pantry_item
            ON ri.user_ingredient_id = pantry_item.id
        LEFT JOIN ingredients i
            ON ri.ingredient_id = i.id
        WHERE ri.recipe_id IN (?)
        ORDER BY ri.id ASC`,
        [recipeIds]
    );

    const ingredientsByRecipe = new Map();
    for (const item of ingredientRows) {
        if (!ingredientsByRecipe.has(item.recipe_id)) {
            ingredientsByRecipe.set(item.recipe_id, []);
        }
        ingredientsByRecipe.get(item.recipe_id).push({
            ingredient_id: item.ingredient_id,
            user_ingredient_id: item.user_ingredient_id,
            name: item.name,
            food_type: item.food_type || "other",
            quantity: item.quantity,
            unit: item.unit,
            is_optional: Boolean(item.is_optional)
        });
    }

    return rows.map((row) => ({
        ...row,
        is_owner: Boolean(row.is_owner),
        already_saved: Boolean(row.already_saved),
        ingredients: ingredientsByRecipe.get(row.id) || []
    }));
};

// Lấy chi tiết một công thức (kiểm tra quyền xem)
const getRecipeById = async (id, requester) => {
    const [recipes] = await db.query(
        `SELECT
            r.*,
            u.full_name AS author_name
        FROM recipes r
        INNER JOIN users u
            ON r.user_id = u.id
        WHERE r.id = ?`,
        [id]
    );

    if (recipes.length === 0) {
        return null;
    }

    const recipe = recipes[0];
    const isOwner = recipe.user_id === requester.id;
    let isFriend = false;
    if (!isOwner && recipe.share_status === "friends") {
        const [friendRows] = await db.query(
            `SELECT 1
             FROM friendships
             WHERE status = 'accepted'
                AND user_low_id = LEAST(?, ?)
                AND user_high_id = GREATEST(?, ?)
             LIMIT 1`,
            [recipe.user_id, requester.id, recipe.user_id, requester.id]
        );
        isFriend = friendRows.length > 0;
    }

    if (!isOwner && !isFriend) {
        const error = new Error("Bạn không có quyền xem công thức riêng tư này.");
        error.statusCode = 403;
        throw error;
    }

    const [ingredients] = await db.query(
        `SELECT
            ri.id,
            ri.ingredient_id,
            ri.user_ingredient_id,
            ${recipeIngredientNameSql} AS name,
            i.category,
            COALESCE(pantry_item.food_type, 'other') AS food_type,
            ri.quantity,
            ri.unit,
            ri.notes,
            ri.is_optional
        FROM recipe_ingredients ri
        LEFT JOIN user_ingredients pantry_item
            ON ri.user_ingredient_id = pantry_item.id
        LEFT JOIN ingredients i
            ON ri.ingredient_id = i.id
        WHERE ri.recipe_id = ?
        ORDER BY ri.id ASC`,
        [id]
    );

    let alreadySaved = false;
    if (!isOwner) {
        const [savedRows] = await db.query(
            `SELECT id
             FROM recipes
             WHERE user_id = ? AND source_recipe_id = ?
             LIMIT 1`,
            [requester.id, id]
        );
        alreadySaved = savedRows.length > 0;
    }

    return {
        ...recipe,
        is_owner: isOwner,
        already_saved: alreadySaved,
        ingredients
    };
};

// Kiểm tra công thức trùng trong phạm vi công thức cá nhân của người dùng
const findDuplicateRecipe = async (userId, data, excludeId = null) => {
    const [recipes] = await db.query(
        `SELECT id
        FROM recipes
        WHERE user_id = ?
          AND LOWER(TRIM(title)) = LOWER(TRIM(?))
          AND id != ?`,
        [userId, data.title, excludeId || 0]
    );

    for (const recipe of recipes) {
        const [ingredients] = await db.query(
            `SELECT
                ri.user_ingredient_id,
                ri.ingredient_id,
                quantity,
                unit,
                is_optional
            FROM recipe_ingredients ri
            WHERE recipe_id = ?
            ORDER BY user_ingredient_id, ingredient_id, is_optional`,
            [recipe.id]
        );

        const newIngredients = [...data.ingredients]
            .map((item) => ({
                ingredient_key: `pantry_${Number(item.user_ingredient_id)}`,
                quantity: item.quantity === null || item.quantity === undefined || item.quantity === ""
                    ? null
                    : Number(item.quantity),
                unit: String(item.unit || "").trim().toLowerCase(),
                is_optional: Boolean(item.is_optional)
            }))
            .sort((a, b) => a.ingredient_key.localeCompare(b.ingredient_key));

        const existingIngredients = ingredients
            .map((item) => ({
                ingredient_key: item.user_ingredient_id === null
                    ? `legacy_${item.ingredient_id}`
                    : `pantry_${Number(item.user_ingredient_id)}`,
                quantity: item.quantity === null ? null : Number(item.quantity),
                unit: String(item.unit || "").trim().toLowerCase(),
                is_optional: Boolean(item.is_optional)
            }))
            .sort((a, b) => a.ingredient_key.localeCompare(b.ingredient_key));

        const isDuplicate =
            JSON.stringify(newIngredients) === JSON.stringify(existingIngredients);

        if (isDuplicate) {
            return recipe.id;
        }
    }

    return null;
};

async function insertRecipeIngredientsFromPantry(connection, userId, recipeId, items) {
    for (const item of items) {
        const [pantryRows] = await connection.query(
            `SELECT
                ui.id,
                ui.ingredient_id,
                COALESCE(NULLIF(ui.custom_name, ''), i.name) AS name,
                ui.unit
             FROM user_ingredients ui
             LEFT JOIN ingredients i ON i.id = ui.ingredient_id
             WHERE ui.id = ? AND ui.user_id = ?
             LIMIT 1`,
            [item.user_ingredient_id, userId]
        );
        if (pantryRows.length === 0) {
            const error = new Error("Nguyên liệu đã chọn không còn trong kho của bạn.");
            error.statusCode = 400;
            error.code = "INGREDIENT_NOT_IN_INVENTORY";
            throw error;
        }

        const pantryItem = pantryRows[0];
        await connection.query(
            `INSERT INTO recipe_ingredients
                (recipe_id, user_ingredient_id, ingredient_id, custom_name, quantity, unit, notes, is_optional)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                recipeId,
                pantryItem.id,
                pantryItem.ingredient_id,
                pantryItem.name,
                item.quantity ?? null,
                item.unit || pantryItem.unit || null,
                item.notes || null,
                item.is_optional ? 1 : 0
            ]
        );
    }
}

// Thêm công thức cá nhân (mặc định private)
const createRecipe = async (userId, data) => {
    const duplicateId = await findDuplicateRecipe(userId, data);

    if (duplicateId) {
        const error = new Error(
            `Công thức này đã tồn tại trong danh sách của bạn (ID: ${duplicateId}).`
        );
        error.statusCode = 409;
        throw error;
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [result] = await connection.query(
            `INSERT INTO recipes
            (user_id, title, description, instructions,
            prep_time_minutes, cook_time_minutes, servings, share_status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'private')`,
            [
                userId,
                data.title.trim(),
                data.description || null,
                data.instructions.trim(),
                data.prep_time_minutes ?? 0,
                data.cook_time_minutes ?? 0,
                data.servings ?? 1
            ]
        );

        const recipeId = result.insertId;

        await insertRecipeIngredientsFromPantry(connection, userId, recipeId, data.ingredients);

        await connection.commit();

        return recipeId;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

// Cập nhật công thức cá nhân (chỉ chủ sở hữu)
const updateRecipe = async (userId, id, data) => {
    const [existingRows] = await db.query(
        "SELECT id, user_id, share_status FROM recipes WHERE id = ? LIMIT 1",
        [id]
    );

    if (existingRows.length === 0) {
        return false;
    }

    if (existingRows[0].user_id !== userId) {
        const error = new Error("Bạn không có quyền chỉnh sửa công thức của người khác.");
        error.statusCode = 403;
        throw error;
    }

    const duplicateId = await findDuplicateRecipe(userId, data, id);

    if (duplicateId) {
        const error = new Error(
            `Công thức này đã tồn tại trong danh sách của bạn (ID: ${duplicateId}).`
        );
        error.statusCode = 409;
        throw error;
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        await connection.query(
            `UPDATE recipes
            SET title = ?,
                description = ?,
                instructions = ?,
                prep_time_minutes = ?,
                cook_time_minutes = ?,
                servings = ?
            WHERE id = ? AND user_id = ?`,
            [
                data.title.trim(),
                data.description || null,
                data.instructions.trim(),
                data.prep_time_minutes ?? 0,
                data.cook_time_minutes ?? 0,
                data.servings ?? 1,
                id,
                userId
            ]
        );

        await connection.query(
            "DELETE FROM recipe_ingredients WHERE recipe_id = ?",
            [id]
        );

        await insertRecipeIngredientsFromPantry(connection, userId, id, data.ingredients);

        await connection.commit();

        return true;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

// Xóa công thức cá nhân (chỉ chủ sở hữu; bản sao của người khác vẫn giữ nguyên)
const deleteRecipe = async (userId, id) => {
    const [existingRows] = await db.query(
        "SELECT id, user_id FROM recipes WHERE id = ? LIMIT 1",
        [id]
    );

    if (existingRows.length === 0) {
        return 0;
    }

    if (existingRows[0].user_id !== userId) {
        const error = new Error("Bạn không có quyền xóa công thức của người khác.");
        error.statusCode = 403;
        throw error;
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        await connection.query(
            "DELETE FROM recipe_ingredients WHERE recipe_id = ?",
            [id]
        );

        const [result] = await connection.query(
            "DELETE FROM recipes WHERE id = ? AND user_id = ?",
            [id, userId]
        );

        await connection.commit();

        return result.affectedRows;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

// Chia sẻ công thức với bạn bè
const submitRecipeForShare = async (userId, recipeId) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [rows] = await connection.query(
            "SELECT id, user_id, share_status FROM recipes WHERE id = ? FOR UPDATE",
            [recipeId]
        );

        if (rows.length === 0) {
            await connection.rollback();
            return null;
        }

        const recipe = rows[0];

        if (recipe.user_id !== userId) {
            const error = new Error("Bạn chỉ có thể chia sẻ công thức của chính mình.");
            error.statusCode = 403;
            throw error;
        }

        if (recipe.share_status === "friends") {
            const error = new Error("Công thức này đã được chia sẻ với bạn bè.");
            error.statusCode = 409;
            throw error;
        }

        await connection.query(
            `UPDATE recipes
             SET share_status = 'friends',
                 submitted_at = NULL,
                 reviewed_by = NULL,
                 reviewed_at = NULL,
                 rejection_reason = NULL
             WHERE id = ? AND user_id = ?`,
            [recipeId, userId]
        );

        await connection.commit();

        return {
            recipe_id: recipeId,
            share_status: "friends"
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

// Thu hồi yêu cầu chia sẻ hoặc đưa công thức về riêng tư
const withdrawRecipeShare = async (userId, recipeId) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [rows] = await connection.query(
            "SELECT id, user_id, share_status FROM recipes WHERE id = ? FOR UPDATE",
            [recipeId]
        );

        if (rows.length === 0) {
            await connection.rollback();
            return null;
        }

        const recipe = rows[0];

        if (recipe.user_id !== userId) {
            const error = new Error("Bạn không có quyền thao tác với công thức này.");
            error.statusCode = 403;
            throw error;
        }

        if (recipe.share_status === "private") {
            const error = new Error("Công thức đang ở chế độ riêng tư.");
            error.statusCode = 400;
            throw error;
        }

        await connection.query(
            `UPDATE recipes
             SET share_status = 'private',
                 submitted_at = NULL,
                 rejection_reason = NULL
             WHERE id = ? AND user_id = ?`,
            [recipeId, userId]
        );

        await connection.commit();

        return {
            recipe_id: recipeId,
            share_status: "private"
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

// Lưu công thức bạn bè chia sẻ thành bản sao độc lập cho người dùng
const saveFriendRecipeAsCopy = async (userId, sourceRecipeId, { forceDuplicate = false } = {}) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [sourceRows] = await connection.query(
            `SELECT r.*, u.full_name AS author_name
             FROM recipes r
             INNER JOIN users u ON r.user_id = u.id
             WHERE r.id = ?
             LIMIT 1`,
            [sourceRecipeId]
        );

        if (sourceRows.length === 0) {
            await connection.rollback();
            return null;
        }

        const source = sourceRows[0];

        if (source.share_status !== "friends") {
            const error = new Error("Công thức này không được chia sẻ với bạn bè.");
            error.statusCode = 403;
            throw error;
        }

        if (source.user_id === userId) {
            const error = new Error("Đây là công thức của chính bạn.");
            error.statusCode = 400;
            throw error;
        }

        const [friendRows] = await connection.query(
            `SELECT 1 FROM friendships
             WHERE status = 'accepted'
                AND user_low_id = LEAST(?, ?)
                AND user_high_id = GREATEST(?, ?)
             LIMIT 1`,
            [source.user_id, userId, source.user_id, userId]
        );
        if (friendRows.length === 0) {
            const error = new Error("Chỉ bạn bè mới có thể lưu công thức được chia sẻ.");
            error.statusCode = 403;
            throw error;
        }

        const [existingCopies] = await connection.query(
            `SELECT id, title
             FROM recipes
             WHERE user_id = ? AND source_recipe_id = ?
             ORDER BY id DESC`,
            [userId, sourceRecipeId]
        );

        if (existingCopies.length > 0 && !forceDuplicate) {
            const error = new Error(
                "Bạn đã lưu bản sao của công thức này rồi. Bạn có muốn tạo thêm bản sao mới không?"
            );
            error.statusCode = 409;
            error.code = "DUPLICATE_SAVED_RECIPE";
            error.existingRecipeId = existingCopies[0].id;
            throw error;
        }

        let copyTitle = source.title;
        if (existingCopies.length > 0) {
            copyTitle = `${source.title} (Bản sao ${existingCopies.length + 1})`;
        }

        const [insertResult] = await connection.query(
            `INSERT INTO recipes
            (user_id, title, description, instructions,
            prep_time_minutes, cook_time_minutes, servings,
            share_status, source_recipe_id, source_recipe_title, source_author_name)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'private', ?, ?, ?)`,
            [
                userId,
                copyTitle.slice(0, 150),
                source.description,
                source.instructions,
                source.prep_time_minutes ?? 0,
                source.cook_time_minutes ?? 0,
                source.servings ?? 1,
                source.id,
                source.title,
                source.author_name
            ]
        );

        const newRecipeId = insertResult.insertId;

        const [sourceIngredients] = await connection.query(
            `SELECT ingredient_id, user_ingredient_id, custom_name, quantity, unit, notes, is_optional
             FROM recipe_ingredients WHERE recipe_id = ? ORDER BY id ASC`,
            [sourceRecipeId]
        );

        for (const item of sourceIngredients) {
            await connection.query(
                `INSERT INTO recipe_ingredients
                (recipe_id, user_ingredient_id, ingredient_id, custom_name, quantity, unit, notes, is_optional)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    newRecipeId,
                    item.user_ingredient_id,
                    item.ingredient_id,
                    item.custom_name,
                    item.quantity,
                    item.unit,
                    item.notes,
                    item.is_optional ? 1 : 0
                ]
            );
        }

        await connection.query(
            `INSERT INTO recipe_saves (user_id, source_recipe_id, saved_recipe_id)
             VALUES (?, ?, ?)`,
            [userId, sourceRecipeId, newRecipeId]
        );

        await connection.commit();

        return {
            id: newRecipeId,
            title: copyTitle.slice(0, 150),
            source_recipe_id: source.id,
            source_recipe_title: source.title,
            source_author_name: source.author_name
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

// Quy đổi đơn vị về đơn vị cơ sở để so sánh
function normalizeUnit(unit) {
    return String(unit || "").trim().toLowerCase();
}

function convertToBaseUnit(quantity, unit) {
    const normalized = normalizeUnit(unit);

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

// Gợi ý món ăn dựa trên nguyên liệu trong kho và công thức bạn bè đã chia sẻ
const getRecipeSuggestions = async (userId) => {
    const [recipes] = await db.query(
        `SELECT
            r.id,
            r.user_id,
            u.full_name AS author_name,
            r.share_status,
            r.title,
            r.description,
            r.instructions,
            r.prep_time_minutes,
            r.cook_time_minutes,
            r.servings,
            ri.ingredient_id,
            ri.user_ingredient_id,
            ${recipeIngredientNameSql} AS ingredient_name,
            COALESCE(pantry_item.food_type, 'other') AS food_type,
            ri.quantity AS required_quantity,
            ri.unit AS required_unit,
            ri.notes,
            ri.is_optional
        FROM recipes r
        INNER JOIN users u
            ON r.user_id = u.id
        LEFT JOIN recipe_ingredients ri
            ON r.id = ri.recipe_id
        LEFT JOIN user_ingredients pantry_item
            ON ri.user_ingredient_id = pantry_item.id
        LEFT JOIN ingredients i
            ON ri.ingredient_id = i.id
        WHERE r.user_id = ? OR (
            r.share_status = 'friends'
            AND EXISTS (
                SELECT 1 FROM friendships f
                WHERE f.status = 'accepted'
                    AND f.user_low_id = LEAST(r.user_id, ?)
                    AND f.user_high_id = GREATEST(r.user_id, ?)
            )
        )
        ORDER BY r.id DESC, ri.id ASC`,
        [userId, userId, userId]
    );

    const [inventory] = await db.query(
        `SELECT
            ui.id,
            ui.ingredient_id,
            COALESCE(NULLIF(ui.custom_name, ''), i.name) AS ingredient_name,
            ui.food_type,
            ui.quantity,
            ui.unit
        FROM user_ingredients ui
        LEFT JOIN ingredients i ON i.id = ui.ingredient_id
        WHERE ui.user_id = ?`,
        [userId]
    );

    const stock = new Map();
    const normalizeIngredientName = (name) => String(name || "").trim().toLocaleLowerCase("vi");
    const stockKey = (ingredientId, name, unit) => {
        const identity = ingredientId !== null && ingredientId !== undefined
            ? `id_${ingredientId}`
            : `name_${normalizeIngredientName(name)}`;
        return `${identity}_${unit}`;
    };

    for (const item of inventory) {
        const converted = convertToBaseUnit(item.quantity, item.unit);
        const keys = [stockKey(item.ingredient_id, item.ingredient_name, converted.unit)];
        if (item.ingredient_name) {
            keys.push(`name_${normalizeIngredientName(item.ingredient_name)}_${converted.unit}`);
        }
        for (const key of keys) {
            stock.set(key, (stock.get(key) || 0) + converted.quantity);
        }
    }

    const recipeMap = new Map();

    for (const row of recipes) {
        if (!recipeMap.has(row.id)) {
            recipeMap.set(row.id, {
                id: row.id,
                user_id: row.user_id,
                author_name: row.author_name,
                is_owner: row.user_id === userId,
                share_status: row.share_status,
                title: row.title,
                description: row.description,
                instructions: row.instructions,
                prep_time_minutes: row.prep_time_minutes,
                cook_time_minutes: row.cook_time_minutes,
                servings: row.servings,
                ingredients: []
            });
        }

        if (row.ingredient_name) {
            recipeMap.get(row.id).ingredients.push({
                ingredient_id: row.ingredient_id,
                user_ingredient_id: row.user_ingredient_id,
                ingredient_name: row.ingredient_name,
                food_type: row.food_type || "other",
                required_quantity: row.required_quantity,
                required_unit: row.required_unit,
                notes: row.notes,
                is_optional: Boolean(row.is_optional)
            });
        }
    }

    const suggestions = [];

    for (const recipe of recipeMap.values()) {
        const requiredIngredients = recipe.ingredients.filter((item) => !item.is_optional);
        const optionalIngredients = recipe.ingredients.filter((item) => item.is_optional);

        const availableIngredients = [];
        const missingIngredients = [];

        for (const item of requiredIngredients) {
            const requiredQuantity = Number(item.required_quantity);

            if (item.required_quantity === null || item.required_quantity === undefined) {
                const exists = inventory.some(
                    (stockItem) => (
                        item.ingredient_id !== null && item.ingredient_id !== undefined
                            && stockItem.ingredient_id === item.ingredient_id
                    ) || normalizeIngredientName(stockItem.ingredient_name) === normalizeIngredientName(item.ingredient_name)
                );

                if (exists) {
                    availableIngredients.push(item);
                } else {
                    missingIngredients.push({
                        ...item,
                        missing_quantity: null,
                        missing_unit: item.required_unit
                    });
                }

                continue;
            }

            const required = convertToBaseUnit(requiredQuantity, item.required_unit);
            const key = stockKey(item.ingredient_id, item.ingredient_name, required.unit);
            const nameKey = `name_${normalizeIngredientName(item.ingredient_name)}_${required.unit}`;
            const availableQuantity = Math.max(stock.get(key) || 0, stock.get(nameKey) || 0);

            if (availableQuantity >= required.quantity) {
                availableIngredients.push(item);
            } else {
                const missingBaseQuantity = required.quantity - availableQuantity;
                let missingQuantity = missingBaseQuantity;
                const originalUnit = normalizeUnit(item.required_unit);

                if (originalUnit === "kg" || originalUnit === "l") {
                    missingQuantity = missingBaseQuantity / 1000;
                } else if (originalUnit === "mg") {
                    missingQuantity = missingBaseQuantity / 0.001;
                }

                missingIngredients.push({
                    ...item,
                    missing_quantity: Number(missingQuantity.toFixed(2)),
                    missing_unit: item.required_unit
                });
            }
        }

        const totalRequired = requiredIngredients.length;
        const totalAvailable = availableIngredients.length;

        const matchPercentage = totalRequired === 0
            ? 0
            : Math.round((totalAvailable / totalRequired) * 100);

        let status = "unavailable";

        if (totalRequired === 0) {
            status = "no_ingredients";
        } else if (totalAvailable === totalRequired) {
            status = "available";
        } else if (totalAvailable > 0) {
            status = "partial";
        }

        suggestions.push({
            ...recipe,
            match_percentage: matchPercentage,
            status,
            available_ingredients: availableIngredients,
            missing_ingredients: missingIngredients,
            optional_ingredients: optionalIngredients
        });
    }

    suggestions.sort((a, b) => {
        if (a.status === "available" && b.status !== "available") {
            return -1;
        }
        if (b.status === "available" && a.status !== "available") {
            return 1;
        }
        return b.match_percentage - a.match_percentage;
    });

    return suggestions;
};

module.exports = {
    getAllRecipes,
    getFriendRecipes,
    getRecipeById,
    createRecipe,
    updateRecipe,
    deleteRecipe,
    submitRecipeForShare,
    withdrawRecipeShare,
    saveFriendRecipeAsCopy,
    getRecipeSuggestions
};
