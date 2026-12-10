-- ------------------------------------------------------------
-- Migration 002: category status for admin category management
-- ------------------------------------------------------------
-- Run this ONCE on a database created with an earlier version of
-- SpendWise_MySQL_Setup.txt. New databases created with the current setup
-- script already have these columns; running it there fails with
-- "Duplicate column name", which is harmless.
--
-- is_active: an admin can deactivate a category that is already used by
-- transactions or budgets. It disappears from users' category lists but
-- existing records keep it.

USE spendwise;

ALTER TABLE categories
    ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER type,
    ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP AFTER created_at;

DESCRIBE categories;
