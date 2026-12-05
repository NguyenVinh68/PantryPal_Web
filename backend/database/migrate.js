const db = require("../src/config/db");

async function columnExists(connection, tableName, columnName) {
    const [rows] = await connection.query(
        `SELECT 1
         FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = ?
           AND COLUMN_NAME = ?
         LIMIT 1`,
        [tableName, columnName]
    );
    return rows.length > 0;
}

async function indexExists(connection, tableName, indexName) {
    const [rows] = await connection.query(
        `SELECT 1
         FROM information_schema.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = ?
           AND INDEX_NAME = ?
         LIMIT 1`,
        [tableName, indexName]
    );
    return rows.length > 0;
}

async function fkExists(connection, tableName, constraintName) {
    const [rows] = await connection.query(
        `SELECT 1
         FROM information_schema.TABLE_CONSTRAINTS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = ?
           AND CONSTRAINT_NAME = ?
           AND CONSTRAINT_TYPE = 'FOREIGN KEY'
         LIMIT 1`,
        [tableName, constraintName]
    );
    return rows.length > 0;
}

async function ensureColumn(connection, tableName, columnName, alterSql) {
    if (!(await columnExists(connection, tableName, columnName))) {
        await connection.query(`ALTER TABLE \`${tableName}\` ${alterSql}`);
    }
}

async function ensureIndex(connection, tableName, indexName, columnsSql) {
    if (!(await indexExists(connection, tableName, indexName))) {
        await connection.query(`ALTER TABLE \`${tableName}\` ADD INDEX \`${indexName}\` (${columnsSql})`);
    }
}

async function ensureFk(connection, tableName, constraintName, fkSql) {
    if (!(await fkExists(connection, tableName, constraintName))) {
        await connection.query(`ALTER TABLE \`${tableName}\` ADD CONSTRAINT \`${constraintName}\` ${fkSql}`);
    }
}

async function runMigration001() {
    const connection = await db.getConnection();
    const migrationName = "001_community_and_rbac";

    try {
        await connection.query(`
            CREATE TABLE IF NOT EXISTS \`schema_migrations\` (
                \`id\` INT NOT NULL AUTO_INCREMENT,
                \`name\` VARCHAR(150) NOT NULL,
                \`executed_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (\`id\`),
                UNIQUE KEY \`uq_schema_migrations_name\` (\`name\`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

        const [done] = await connection.query(
            "SELECT id FROM schema_migrations WHERE name = ? LIMIT 1",
            [migrationName]
        );
        if (done.length > 0) {
            console.log(`Migration ${migrationName} already applied.`);
            return;
        }

        // 1. users table updates
        await ensureColumn(
            connection,
            "users",
            "role",
            "ADD COLUMN `role` ENUM('user', 'admin') NOT NULL DEFAULT 'user' AFTER `password_hash`"
        );
        await ensureColumn(
            connection,
            "users",
            "account_status",
            "ADD COLUMN `account_status` ENUM('active', 'locked') NOT NULL DEFAULT 'active' AFTER `role`"
        );
        await ensureIndex(connection, "users", "idx_users_role", "`role`");
        await ensureIndex(connection, "users", "idx_users_account_status", "`account_status`");
        await ensureIndex(connection, "users", "idx_users_created_at", "`created_at`");

        // 2. recipes table updates
        await ensureColumn(
            connection,
            "recipes",
            "user_id",
            "ADD COLUMN `user_id` INT NULL AFTER `id`"
        );
        await ensureColumn(
            connection,
            "recipes",
            "share_status",
            "ADD COLUMN `share_status` ENUM('private', 'pending', 'approved', 'rejected') NOT NULL DEFAULT 'private' AFTER `servings`"
        );
        await ensureColumn(
            connection,
            "recipes",
            "source_recipe_id",
            "ADD COLUMN `source_recipe_id` INT NULL AFTER `share_status`"
        );
        await ensureColumn(
            connection,
            "recipes",
            "source_recipe_title",
            "ADD COLUMN `source_recipe_title` VARCHAR(150) NULL AFTER `source_recipe_id`"
        );
        await ensureColumn(
            connection,
            "recipes",
            "source_author_name",
            "ADD COLUMN `source_author_name` VARCHAR(100) NULL AFTER `source_recipe_title`"
        );
        await ensureColumn(
            connection,
            "recipes",
            "submitted_at",
            "ADD COLUMN `submitted_at` TIMESTAMP NULL DEFAULT NULL AFTER `source_author_name`"
        );
        await ensureColumn(
            connection,
            "recipes",
            "reviewed_by",
            "ADD COLUMN `reviewed_by` INT NULL DEFAULT NULL AFTER `submitted_at`"
        );
        await ensureColumn(
            connection,
            "recipes",
            "reviewed_at",
            "ADD COLUMN `reviewed_at` TIMESTAMP NULL DEFAULT NULL AFTER `reviewed_by`"
        );
        await ensureColumn(
            connection,
            "recipes",
            "rejection_reason",
            "ADD COLUMN `rejection_reason` TEXT NULL AFTER `reviewed_at`"
        );

        // Safely backfill existing recipes.user_id without losing data
        const [[firstUser]] = await connection.query(
            "SELECT id FROM users ORDER BY id ASC LIMIT 1"
        );
        if (firstUser) {
            // Link recipes referenced in meal_plan_items to the respective meal_plan owner
            await connection.query(`
                UPDATE recipes r
                INNER JOIN (
                    SELECT mpi.recipe_id, MIN(mp.user_id) AS owner_id
                    FROM meal_plan_items mpi
                    INNER JOIN meal_plans mp ON mpi.meal_plan_id = mp.id
                    GROUP BY mpi.recipe_id
                ) src ON r.id = src.recipe_id
                SET r.user_id = src.owner_id
                WHERE r.user_id IS NULL
            `);

            // Fallback any remaining legacy recipes to earliest user
            await connection.query(
                "UPDATE recipes SET user_id = ? WHERE user_id IS NULL",
                [firstUser.id]
            );

            await connection.query(
                "ALTER TABLE `recipes` MODIFY COLUMN `user_id` INT NOT NULL"
            );
        }

        await ensureIndex(connection, "recipes", "idx_recipes_user_id", "`user_id`");
        await ensureIndex(connection, "recipes", "idx_recipes_share_status", "`share_status`");
        await ensureIndex(connection, "recipes", "idx_recipes_source_recipe_id", "`source_recipe_id`");
        await ensureIndex(connection, "recipes", "idx_recipes_created_at", "`created_at`");

        await ensureFk(
            connection,
            "recipes",
            "fk_recipes_user",
            "FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE"
        );
        await ensureFk(
            connection,
            "recipes",
            "fk_recipes_source",
            "FOREIGN KEY (`source_recipe_id`) REFERENCES `recipes` (`id`) ON DELETE SET NULL"
        );
        await ensureFk(
            connection,
            "recipes",
            "fk_recipes_reviewer",
            "FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL"
        );

        // 3. recipe_share_requests
        await connection.query(`
            CREATE TABLE IF NOT EXISTS \`recipe_share_requests\` (
                \`id\` INT NOT NULL AUTO_INCREMENT,
                \`recipe_id\` INT NOT NULL,
                \`user_id\` INT NOT NULL,
                \`status\` ENUM('pending', 'approved', 'rejected', 'revoked', 'cancelled') NOT NULL DEFAULT 'pending',
                \`submitted_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                \`reviewed_by\` INT NULL DEFAULT NULL,
                \`reviewed_at\` TIMESTAMP NULL DEFAULT NULL,
                \`review_note\` TEXT NULL,
                \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                PRIMARY KEY (\`id\`),
                INDEX \`idx_rsr_recipe_id\` (\`recipe_id\`),
                INDEX \`idx_rsr_user_id\` (\`user_id\`),
                INDEX \`idx_rsr_status\` (\`status\`),
                INDEX \`idx_rsr_submitted_at\` (\`submitted_at\`),
                CONSTRAINT \`fk_rsr_recipe\` FOREIGN KEY (\`recipe_id\`) REFERENCES \`recipes\` (\`id\`) ON DELETE CASCADE,
                CONSTRAINT \`fk_rsr_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE,
                CONSTRAINT \`fk_rsr_reviewer\` FOREIGN KEY (\`reviewed_by\`) REFERENCES \`users\` (\`id\`) ON DELETE SET NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

        // 4. recipe_saves
        await connection.query(`
            CREATE TABLE IF NOT EXISTS \`recipe_saves\` (
                \`id\` INT NOT NULL AUTO_INCREMENT,
                \`user_id\` INT NOT NULL,
                \`source_recipe_id\` INT NULL,
                \`saved_recipe_id\` INT NOT NULL,
                \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (\`id\`),
                INDEX \`idx_recipe_saves_user_source\` (\`user_id\`, \`source_recipe_id\`),
                INDEX \`idx_recipe_saves_source\` (\`source_recipe_id\`),
                INDEX \`idx_recipe_saves_saved\` (\`saved_recipe_id\`),
                CONSTRAINT \`fk_recipe_saves_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE,
                CONSTRAINT \`fk_recipe_saves_source\` FOREIGN KEY (\`source_recipe_id\`) REFERENCES \`recipes\` (\`id\`) ON DELETE SET NULL,
                CONSTRAINT \`fk_recipe_saves_saved\` FOREIGN KEY (\`saved_recipe_id\`) REFERENCES \`recipes\` (\`id\`) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

        // 5. admin_activity_logs
        await connection.query(`
            CREATE TABLE IF NOT EXISTS \`admin_activity_logs\` (
                \`id\` INT NOT NULL AUTO_INCREMENT,
                \`admin_id\` INT NOT NULL,
                \`action\` VARCHAR(80) NOT NULL,
                \`target_type\` VARCHAR(50) NOT NULL,
                \`target_id\` INT NOT NULL,
                \`details\` TEXT NULL,
                \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (\`id\`),
                INDEX \`idx_aal_admin_id\` (\`admin_id\`),
                INDEX \`idx_aal_action\` (\`action\`),
                INDEX \`idx_aal_target\` (\`target_type\`, \`target_id\`),
                INDEX \`idx_aal_created_at\` (\`created_at\`),
                CONSTRAINT \`fk_aal_admin\` FOREIGN KEY (\`admin_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

        await connection.query(
            "INSERT INTO schema_migrations (name) VALUES (?)",
            [migrationName]
        );

        console.log(`Migration ${migrationName} applied successfully.`);
    } finally {
        connection.release();
    }
}

async function runMigration002() {
    const connection = await db.getConnection();
    const migrationName = "002_user_defined_ingredients";

    try {
        const [done] = await connection.query(
            "SELECT id FROM schema_migrations WHERE name = ? LIMIT 1",
            [migrationName]
        );

        if (done.length > 0) {
            console.log(`Migration ${migrationName} already applied.`);
            return;
        }

        await ensureColumn(
            connection,
            "user_ingredients",
            "custom_name",
            "ADD COLUMN `custom_name` VARCHAR(100) NULL AFTER `ingredient_id`"
        );

        const [ingredientIdColumns] = await connection.query(
            `SELECT IS_NULLABLE
             FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE()
               AND TABLE_NAME = 'user_ingredients'
               AND COLUMN_NAME = 'ingredient_id'
             LIMIT 1`
        );

        if (ingredientIdColumns[0]?.IS_NULLABLE === "NO") {
            await connection.query(
                "ALTER TABLE `user_ingredients` MODIFY COLUMN `ingredient_id` INT NULL"
            );
        }

        await connection.query(
            "INSERT INTO schema_migrations (name) VALUES (?)",
            [migrationName]
        );

        console.log(`Migration ${migrationName} applied successfully.`);
    } finally {
        connection.release();
    }
}

async function runMigration003() {
    const connection = await db.getConnection();
    const migrationName = "003_custom_recipe_ingredients";

    try {
        const [done] = await connection.query(
            "SELECT id FROM schema_migrations WHERE name = ? LIMIT 1",
            [migrationName]
        );

        if (done.length > 0) {
            console.log(`Migration ${migrationName} already applied.`);
            return;
        }

        await ensureColumn(
            connection,
            "recipe_ingredients",
            "custom_name",
            "ADD COLUMN `custom_name` VARCHAR(100) NULL AFTER `ingredient_id`"
        );
        await ensureColumn(
            connection,
            "recipe_ingredients",
            "food_type",
            "ADD COLUMN `food_type` VARCHAR(30) NOT NULL DEFAULT 'other' AFTER `custom_name`"
        );

        const [ingredientIdColumns] = await connection.query(
            `SELECT IS_NULLABLE
             FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE()
               AND TABLE_NAME = 'recipe_ingredients'
               AND COLUMN_NAME = 'ingredient_id'
             LIMIT 1`
        );
        if (ingredientIdColumns[0]?.IS_NULLABLE === "NO") {
            await connection.query(
                "ALTER TABLE `recipe_ingredients` MODIFY COLUMN `ingredient_id` INT NULL"
            );
        }

        // Assign a useful icon category to existing catalog-based recipe ingredients.
        await connection.query(`
            UPDATE recipe_ingredients ri
            LEFT JOIN ingredients i ON i.id = ri.ingredient_id
            SET ri.food_type = CASE LOWER(TRIM(COALESCE(i.category, '')))
                WHEN 'thịt' THEN 'meat'
                WHEN 'hải sản' THEN 'seafood'
                WHEN 'rau củ' THEN 'vegetable'
                WHEN 'rau' THEN 'vegetable'
                WHEN 'trái cây' THEN 'fruit'
                WHEN 'hoa quả' THEN 'fruit'
                WHEN 'trứng' THEN 'dairy'
                WHEN 'sữa' THEN 'dairy'
                WHEN 'ngũ cốc' THEN 'grain'
                WHEN 'gia vị' THEN 'spice'
                ELSE 'other'
            END
            WHERE ri.food_type = 'other' AND ri.custom_name IS NULL
        `);

        await connection.query(
            "INSERT INTO schema_migrations (name) VALUES (?)",
            [migrationName]
        );
        console.log(`Migration ${migrationName} applied successfully.`);
    } finally {
        connection.release();
    }
}

async function runMigration004() {
    const connection = await db.getConnection();
    const migrationName = "004_custom_shopping_list_ingredients";

    try {
        const [done] = await connection.query(
            "SELECT id FROM schema_migrations WHERE name = ? LIMIT 1",
            [migrationName]
        );
        if (done.length > 0) {
            console.log(`Migration ${migrationName} already applied.`);
            return;
        }

        await ensureColumn(
            connection,
            "shopping_list_items",
            "custom_name",
            "ADD COLUMN `custom_name` VARCHAR(100) NULL AFTER `ingredient_id`"
        );
        await ensureColumn(
            connection,
            "shopping_list_items",
            "food_type",
            "ADD COLUMN `food_type` VARCHAR(30) NOT NULL DEFAULT 'other' AFTER `custom_name`"
        );

        const [ingredientIdColumns] = await connection.query(
            `SELECT IS_NULLABLE
             FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE()
               AND TABLE_NAME = 'shopping_list_items'
               AND COLUMN_NAME = 'ingredient_id'
             LIMIT 1`
        );
        if (ingredientIdColumns[0]?.IS_NULLABLE === "NO") {
            await connection.query(
                "ALTER TABLE `shopping_list_items` MODIFY COLUMN `ingredient_id` INT NULL"
            );
        }

        await connection.query(`
            UPDATE shopping_list_items sli
            LEFT JOIN ingredients i ON i.id = sli.ingredient_id
            SET sli.food_type = CASE LOWER(TRIM(COALESCE(i.category, '')))
                WHEN 'thịt' THEN 'meat'
                WHEN 'hải sản' THEN 'seafood'
                WHEN 'rau củ' THEN 'vegetable'
                WHEN 'rau' THEN 'vegetable'
                WHEN 'trái cây' THEN 'fruit'
                WHEN 'hoa quả' THEN 'fruit'
                WHEN 'trứng' THEN 'dairy'
                WHEN 'sữa' THEN 'dairy'
                WHEN 'ngũ cốc' THEN 'grain'
                WHEN 'gia vị' THEN 'spice'
                ELSE 'other'
            END
            WHERE sli.food_type = 'other' AND sli.custom_name IS NULL
        `);

        await connection.query(
            "INSERT INTO schema_migrations (name) VALUES (?)",
            [migrationName]
        );
        console.log(`Migration ${migrationName} applied successfully.`);
    } finally {
        connection.release();
    }
}

async function runMigration005() {
    const connection = await db.getConnection();
    const migrationName = "005_pantry_owned_recipe_ingredients";

    try {
        const [done] = await connection.query(
            "SELECT id FROM schema_migrations WHERE name = ? LIMIT 1",
            [migrationName]
        );
        if (done.length > 0) {
            console.log(`Migration ${migrationName} already applied.`);
            return;
        }

        await ensureColumn(
            connection,
            "user_ingredients",
            "food_type",
            "ADD COLUMN `food_type` VARCHAR(30) NOT NULL DEFAULT 'other' AFTER `custom_name`"
        );
        await ensureColumn(
            connection,
            "recipe_ingredients",
            "user_ingredient_id",
            "ADD COLUMN `user_ingredient_id` INT NULL AFTER `recipe_id`"
        );

        await connection.query(`
            UPDATE user_ingredients ui
            LEFT JOIN ingredients i ON i.id = ui.ingredient_id
            SET ui.food_type = CASE LOWER(TRIM(COALESCE(i.category, '')))
                WHEN 'thịt' THEN 'meat'
                WHEN 'hải sản' THEN 'seafood'
                WHEN 'rau củ' THEN 'vegetable'
                WHEN 'rau' THEN 'vegetable'
                WHEN 'trái cây' THEN 'fruit'
                WHEN 'hoa quả' THEN 'fruit'
                WHEN 'trứng' THEN 'dairy'
                WHEN 'sữa' THEN 'dairy'
                WHEN 'ngũ cốc' THEN 'grain'
                WHEN 'gia vị' THEN 'spice'
                ELSE 'other'
            END
            WHERE ui.food_type = 'other'
        `);

        // Link legacy recipe rows to the owner's pantry when a matching item exists.
        await connection.query(`
            UPDATE recipe_ingredients ri
            INNER JOIN recipes r ON r.id = ri.recipe_id
            INNER JOIN user_ingredients ui
                ON ui.user_id = r.user_id
                AND (
                    (ri.ingredient_id IS NOT NULL AND ui.ingredient_id = ri.ingredient_id)
                    OR (
                        ri.custom_name IS NOT NULL
                        AND LOWER(TRIM(ui.custom_name)) = LOWER(TRIM(ri.custom_name))
                    )
                )
            SET ri.user_ingredient_id = ui.id
            WHERE ri.user_ingredient_id IS NULL
        `);

        await ensureIndex(
            connection,
            "recipe_ingredients",
            "idx_recipe_ingredients_recipe_id",
            "`recipe_id`"
        );
        if (await indexExists(connection, "recipe_ingredients", "recipe_id")) {
            await connection.query("ALTER TABLE `recipe_ingredients` DROP INDEX `recipe_id`");
        }
        if (!(await indexExists(connection, "recipe_ingredients", "uq_recipe_user_ingredient"))) {
            await connection.query(
                "ALTER TABLE `recipe_ingredients` ADD UNIQUE KEY `uq_recipe_user_ingredient` (`recipe_id`, `user_ingredient_id`)"
            );
        }
        await ensureFk(
            connection,
            "recipe_ingredients",
            "fk_recipe_ingredients_user_ingredient",
            "FOREIGN KEY (`user_ingredient_id`) REFERENCES `user_ingredients` (`id`) ON DELETE SET NULL"
        );

        if (await columnExists(connection, "recipe_ingredients", "food_type")) {
            await connection.query("ALTER TABLE `recipe_ingredients` DROP COLUMN `food_type`");
        }

        await connection.query(
            "INSERT INTO schema_migrations (name) VALUES (?)",
            [migrationName]
        );
        console.log(`Migration ${migrationName} applied successfully.`);
    } finally {
        connection.release();
    }
}

async function runMigration006() {
    const connection = await db.getConnection();
    const migrationName = "006_friendships_and_friend_recipe_shares";

    try {
        const [done] = await connection.query(
            "SELECT id FROM schema_migrations WHERE name = ? LIMIT 1",
            [migrationName]
        );
        if (done.length > 0) {
            console.log(`Migration ${migrationName} already applied.`);
            return;
        }

        await connection.query(`
            CREATE TABLE IF NOT EXISTS \`friendships\` (
                \`user_low_id\` INT NOT NULL,
                \`user_high_id\` INT NOT NULL,
                \`requested_by\` INT NOT NULL,
                \`status\` ENUM('pending', 'accepted', 'rejected') NOT NULL DEFAULT 'pending',
                \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                PRIMARY KEY (\`user_low_id\`, \`user_high_id\`),
                INDEX \`idx_friendships_low_status\` (\`user_low_id\`, \`status\`),
                INDEX \`idx_friendships_high_status\` (\`user_high_id\`, \`status\`),
                CONSTRAINT \`fk_friendships_low_user\` FOREIGN KEY (\`user_low_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE,
                CONSTRAINT \`fk_friendships_high_user\` FOREIGN KEY (\`user_high_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE,
                CONSTRAINT \`fk_friendships_requester\` FOREIGN KEY (\`requested_by\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

        await connection.query(`
            ALTER TABLE \`recipes\`
            MODIFY COLUMN \`share_status\` ENUM('private', 'pending', 'approved', 'rejected', 'friends')
            NOT NULL DEFAULT 'private'
        `);
        await connection.query(
            "UPDATE recipes SET share_status = 'friends' WHERE share_status = 'approved'"
        );
        await connection.query(
            "UPDATE recipes SET share_status = 'private' WHERE share_status IN ('pending', 'rejected')"
        );
        await connection.query(`
            ALTER TABLE \`recipes\`
            MODIFY COLUMN \`share_status\` ENUM('private', 'friends') NOT NULL DEFAULT 'private'
        `);

        await connection.query(
            "INSERT INTO schema_migrations (name) VALUES (?)",
            [migrationName]
        );
        console.log(`Migration ${migrationName} applied successfully.`);
    } finally {
        connection.release();
    }
}

if (require.main === module) {
    runMigration001()
        .then(runMigration002)
        .then(runMigration003)
        .then(runMigration004)
        .then(runMigration005)
        .then(runMigration006)
        .then(() => process.exit(0))
        .catch((err) => {
            console.error("Migration failed:", err);
            process.exit(1);
        });
}

module.exports = {
    runMigration001,
    runMigration002,
    runMigration003,
    runMigration004,
    runMigration005,
    runMigration006
};
