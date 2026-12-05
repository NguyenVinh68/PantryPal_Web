-- Migration 001: RBAC, Personal & Community Recipes, Share Moderation, Independent Copies, Admin Logs
-- Compatible with MySQL 8.4 (executed via backend/database/migrate.js for idempotency & safe data backfill)

CREATE TABLE IF NOT EXISTS `schema_migrations` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(150) NOT NULL,
  `executed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_schema_migrations_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 1. users: role & account_status
ALTER TABLE `users`
  ADD COLUMN `role` ENUM('user', 'admin') NOT NULL DEFAULT 'user' AFTER `password_hash`,
  ADD COLUMN `account_status` ENUM('active', 'locked') NOT NULL DEFAULT 'active' AFTER `role`,
  ADD INDEX `idx_users_role` (`role`),
  ADD INDEX `idx_users_account_status` (`account_status`),
  ADD INDEX `idx_users_created_at` (`created_at`);

-- 2. recipes: ownership, sharing status, origin tracking, moderation metadata
ALTER TABLE `recipes`
  ADD COLUMN `user_id` INT NULL AFTER `id`,
  ADD COLUMN `share_status` ENUM('private', 'pending', 'approved', 'rejected') NOT NULL DEFAULT 'private' AFTER `servings`,
  ADD COLUMN `source_recipe_id` INT NULL AFTER `share_status`,
  ADD COLUMN `source_recipe_title` VARCHAR(150) NULL AFTER `source_recipe_id`,
  ADD COLUMN `source_author_name` VARCHAR(100) NULL AFTER `source_recipe_title`,
  ADD COLUMN `submitted_at` TIMESTAMP NULL DEFAULT NULL AFTER `source_author_name`,
  ADD COLUMN `reviewed_by` INT NULL DEFAULT NULL AFTER `submitted_at`,
  ADD COLUMN `reviewed_at` TIMESTAMP NULL DEFAULT NULL AFTER `reviewed_by`,
  ADD COLUMN `rejection_reason` TEXT NULL AFTER `reviewed_at`;

-- Backfill recipes.user_id from meal_plans or fallback earliest user before setting NOT NULL
-- (Handled safely in migrate.js)

ALTER TABLE `recipes`
  MODIFY COLUMN `user_id` INT NOT NULL,
  ADD INDEX `idx_recipes_user_id` (`user_id`),
  ADD INDEX `idx_recipes_share_status` (`share_status`),
  ADD INDEX `idx_recipes_source_recipe_id` (`source_recipe_id`),
  ADD INDEX `idx_recipes_created_at` (`created_at`),
  ADD CONSTRAINT `fk_recipes_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_recipes_source` FOREIGN KEY (`source_recipe_id`) REFERENCES `recipes` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_recipes_reviewer` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

-- 3. recipe_share_requests: share requests & moderation history
CREATE TABLE IF NOT EXISTS `recipe_share_requests` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `recipe_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  `status` ENUM('pending', 'approved', 'rejected', 'revoked', 'cancelled') NOT NULL DEFAULT 'pending',
  `submitted_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `reviewed_by` INT NULL DEFAULT NULL,
  `reviewed_at` TIMESTAMP NULL DEFAULT NULL,
  `review_note` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_rsr_recipe_id` (`recipe_id`),
  INDEX `idx_rsr_user_id` (`user_id`),
  INDEX `idx_rsr_status` (`status`),
  INDEX `idx_rsr_submitted_at` (`submitted_at`),
  CONSTRAINT `fk_rsr_recipe` FOREIGN KEY (`recipe_id`) REFERENCES `recipes` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rsr_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rsr_reviewer` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. recipe_saves: track independent copies saved from community recipes
CREATE TABLE IF NOT EXISTS `recipe_saves` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `user_id` INT NOT NULL,
  `source_recipe_id` INT NULL,
  `saved_recipe_id` INT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_recipe_saves_user_source` (`user_id`, `source_recipe_id`),
  INDEX `idx_recipe_saves_source` (`source_recipe_id`),
  INDEX `idx_recipe_saves_saved` (`saved_recipe_id`),
  CONSTRAINT `fk_recipe_saves_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_recipe_saves_source` FOREIGN KEY (`source_recipe_id`) REFERENCES `recipes` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_recipe_saves_saved` FOREIGN KEY (`saved_recipe_id`) REFERENCES `recipes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. admin_activity_logs: audit log for admin actions
CREATE TABLE IF NOT EXISTS `admin_activity_logs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `admin_id` INT NOT NULL,
  `action` VARCHAR(80) NOT NULL,
  `target_type` VARCHAR(50) NOT NULL,
  `target_id` INT NOT NULL,
  `details` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_aal_admin_id` (`admin_id`),
  INDEX `idx_aal_action` (`action`),
  INDEX `idx_aal_target` (`target_type`, `target_id`),
  INDEX `idx_aal_created_at` (`created_at`),
  CONSTRAINT `fk_aal_admin` FOREIGN KEY (`admin_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
