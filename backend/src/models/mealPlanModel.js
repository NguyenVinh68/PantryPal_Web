const db = require("../config/db");

// Kiểm tra công thức thuộc về người dùng hoặc được một người bạn chia sẻ
async function assertAccessibleRecipes(connection, userId, items) {
    const recipeIds = [...new Set((items || []).map((item) => Number(item.recipe_id)))];
    if (recipeIds.length === 0) return;

    const [rows] = await connection.query(
        `SELECT id
         FROM recipes
         WHERE id IN (?)
            AND (
                user_id = ?
                OR (
                    share_status = 'friends'
                    AND EXISTS (
                        SELECT 1 FROM friendships f
                        WHERE f.status = 'accepted'
                            AND f.user_low_id = LEAST(recipes.user_id, ?)
                            AND f.user_high_id = GREATEST(recipes.user_id, ?)
                    )
                )
            )`,
        [recipeIds, userId, userId, userId]
    );

    if (rows.length !== recipeIds.length) {
        const error = new Error("Công thức được chọn không tồn tại hoặc không thuộc quyền truy cập của bạn.");
        error.statusCode = 403;
        throw error;
    }
}

// Lấy danh sách thực đơn và các món ăn
const getAllMealPlans = async (userId) => {
    const [plans] = await db.query(
        `SELECT *
        FROM meal_plans
        WHERE user_id = ?
        ORDER BY start_date DESC`,
        [userId]
    );

    for (const plan of plans) {
        const [items] = await db.query(
            `SELECT
                mpi.id,
                mpi.recipe_id,
                r.title AS recipe_title,
                mpi.planned_date,
                mpi.meal_type,
                mpi.servings,
                mpi.notes
            FROM meal_plan_items mpi
            INNER JOIN recipes r ON mpi.recipe_id = r.id
            WHERE mpi.meal_plan_id = ?
            ORDER BY mpi.planned_date ASC`,
            [plan.id]
        );

        plan.items = items;
    }

    return plans;
};

// Lấy chi tiết một thực đơn
const getMealPlanById = async (userId, id) => {
    const [plans] = await db.query(
        `SELECT *
        FROM meal_plans
        WHERE id = ? AND user_id = ?`,
        [id, userId]
    );

    if (plans.length === 0) {
        return null;
    }

    const [items] = await db.query(
        `SELECT
            mpi.id,
            mpi.recipe_id,
            r.title AS recipe_title,
            mpi.planned_date,
            mpi.meal_type,
            mpi.servings,
            mpi.notes
        FROM meal_plan_items mpi
        INNER JOIN recipes r ON mpi.recipe_id = r.id
        WHERE mpi.meal_plan_id = ?
        ORDER BY mpi.planned_date ASC`,
        [id]
    );

    return {
        ...plans[0],
        items
    };
};

// Tạo thực đơn
const createMealPlan = async (userId, data) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        await assertAccessibleRecipes(connection, userId, data.items);

        const [result] = await connection.query(
            `INSERT INTO meal_plans
            (user_id, plan_name, start_date, end_date)
            VALUES (?, ?, ?, ?)`,
            [
                userId,
                data.plan_name,
                data.start_date,
                data.end_date
            ]
        );

        const mealPlanId = result.insertId;

        for (const item of data.items || []) {
            await connection.query(
                `INSERT INTO meal_plan_items
                (meal_plan_id, recipe_id, planned_date,
                meal_type, servings, notes)
                VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    mealPlanId,
                    item.recipe_id,
                    item.planned_date,
                    item.meal_type,
                    item.servings ?? 1,
                    item.notes || null
                ]
            );
        }

        await connection.commit();

        return mealPlanId;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

// Cập nhật thực đơn
const updateMealPlan = async (userId, id, data) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        await assertAccessibleRecipes(connection, userId, data.items);

        const [result] = await connection.query(
            `UPDATE meal_plans
            SET plan_name = ?,
                start_date = ?,
                end_date = ?
            WHERE id = ? AND user_id = ?`,
            [
                data.plan_name,
                data.start_date,
                data.end_date,
                id,
                userId
            ]
        );

        if (result.affectedRows === 0) {
            const [existing] = await connection.query(
                `SELECT id FROM meal_plans
                WHERE id = ? AND user_id = ?`,
                [id, userId]
            );

            if (existing.length === 0) {
                await connection.rollback();
                return false;
            }
        }

        await connection.query(
            `DELETE FROM meal_plan_items
             WHERE meal_plan_id = ?
             AND EXISTS (
                 SELECT 1
                 FROM meal_plans
                 WHERE meal_plans.id = meal_plan_items.meal_plan_id
                 AND meal_plans.user_id = ?
             )`,
            [id, userId]
        );

        for (const item of data.items || []) {
            await connection.query(
                `INSERT INTO meal_plan_items
                (meal_plan_id, recipe_id, planned_date,
                meal_type, servings, notes)
                VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    id,
                    item.recipe_id,
                    item.planned_date,
                    item.meal_type,
                    item.servings ?? 1,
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
};

// Xóa thực đơn
const deleteMealPlan = async (userId, id) => {
    const [result] = await db.query(
        `DELETE FROM meal_plans
        WHERE id = ? AND user_id = ?`,
        [id, userId]
    );

    return result.affectedRows;
};

module.exports = {
    getAllMealPlans,
    getMealPlanById,
    createMealPlan,
    updateMealPlan,
    deleteMealPlan
};
