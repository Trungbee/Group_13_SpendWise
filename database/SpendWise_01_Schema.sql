-- ============================================================
-- SpendWise - 01 Schema
-- ============================================================
-- Creates the `spendwise` database and all of its tables.
-- Contains no data. Run SpendWise_02_Data.sql afterwards to add
-- the starter categories and suggested budget plans.
--
-- This file replaces the old setup script and migrations 002-005.
-- It is safe to run more than once (IF NOT EXISTS everywhere), but it
-- does NOT upgrade a database created from an older version. For an old
-- database, drop it and recreate it from these two files.
-- ============================================================

CREATE DATABASE IF NOT EXISTS spendwise
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE spendwise;

-- ------------------------------------------------------------
-- 1. Users
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
    id INT NOT NULL AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    status ENUM('active', 'disabled') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_username (username),
    UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 2. Email verifications and password resets
-- ------------------------------------------------------------
-- Sign ups are held in this table until the user enters the code that was
-- emailed to them. Only then is a row created in `users`.

CREATE TABLE IF NOT EXISTS email_verifications (
    email VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    code_hash CHAR(64) NOT NULL,
    attempts TINYINT NOT NULL DEFAULT 0,
    expires_at DATETIME NOT NULL,
    last_sent_at DATETIME NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (email)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- Password resets: one row per user, created when they ask for a code and
-- deleted when the password is changed.
-- sent_count / count_started_at: codes sent in the current 24-hour window.

CREATE TABLE IF NOT EXISTS password_resets (
    user_id INT NOT NULL,
    code_hash CHAR(64) NOT NULL,
    attempts TINYINT NOT NULL DEFAULT 0,
    expires_at DATETIME NOT NULL,
    last_sent_at DATETIME NOT NULL,
    sent_count INT NOT NULL DEFAULT 1,
    count_started_at DATETIME NOT NULL,
    PRIMARY KEY (user_id),
    CONSTRAINT fk_password_resets_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 3. Categories
-- ------------------------------------------------------------
-- is_active: an admin can deactivate a category that is already used by
-- transactions or budgets. It disappears from users' category lists but
-- existing records keep it.

CREATE TABLE IF NOT EXISTS categories (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL,
    type ENUM('income', 'expense') NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_categories_name_type (name, type)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 4. Transactions
-- ------------------------------------------------------------
-- sms_datetime:        exact time printed on the SMS (transaction_date is a
--                      DATE only).
-- source_fingerprint:  hash of user + type + amount + SMS date/time. The unique
--                      key means the same SMS can never be saved twice, even if
--                      the user double-clicks or uploads overlapping screenshots.
--                      Manually entered transactions keep it NULL (NULLs never
--                      clash).

CREATE TABLE IF NOT EXISTS transactions (
    id INT NOT NULL AUTO_INCREMENT,
    user_id INT NOT NULL,
    category_id INT NOT NULL,
    type ENUM('income', 'expense') NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    description VARCHAR(255) NULL,
    transaction_date DATE NOT NULL,
    sms_datetime DATETIME NULL,
    source_fingerprint CHAR(64) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_transactions_user_fingerprint (user_id, source_fingerprint),
    KEY idx_transactions_user_date (user_id, transaction_date),
    KEY idx_transactions_category (category_id),
    CONSTRAINT fk_transactions_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_transactions_category
        FOREIGN KEY (category_id) REFERENCES categories(id),
    CONSTRAINT chk_transactions_amount CHECK (amount > 0)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 5. AI usage
-- ------------------------------------------------------------
-- How many screenshots a user scanned per day (the free AI quota is shared).

CREATE TABLE IF NOT EXISTS sms_scan_usage (
    user_id INT NOT NULL,
    usage_date DATE NOT NULL,
    scans INT NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, usage_date),
    CONSTRAINT fk_sms_scan_usage_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- How many messages a user sent to the assistant per day. The messages
-- themselves are not stored.

CREATE TABLE IF NOT EXISTS chat_usage (
    user_id INT NOT NULL,
    usage_date DATE NOT NULL,
    messages INT NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, usage_date),
    CONSTRAINT fk_chat_usage_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 6. Budgets
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS budgets (
    id INT NOT NULL AUTO_INCREMENT,
    user_id INT NOT NULL,
    category_id INT NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    budget_month TINYINT NOT NULL,
    budget_year SMALLINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_budgets_user_category_period
        (user_id, category_id, budget_month, budget_year),
    KEY idx_budgets_category (category_id),
    CONSTRAINT fk_budgets_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_budgets_category
        FOREIGN KEY (category_id) REFERENCES categories(id),
    CONSTRAINT chk_budgets_amount CHECK (amount > 0),
    CONSTRAINT chk_budgets_month CHECK (budget_month BETWEEN 1 AND 12)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 7. Suggested budgets
-- ------------------------------------------------------------
-- Admins define income ranges, each with premade budget plans (a monthly
-- amount per expense category). Users can import a plan into their own budgets.
--
-- suggested_income_ranges  e.g. "10 - 20 million" (min inclusive, max exclusive;
--                          max NULL = no upper limit)
-- suggested_plans          a named plan inside a range
-- suggested_plan_items     the amount suggested for one category in a plan
--
-- Deleting a range deletes its plans and their items. Deleting a category
-- removes it from any plan that listed it.

CREATE TABLE IF NOT EXISTS suggested_income_ranges (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    min_income DECIMAL(15,2) NOT NULL DEFAULT 0,
    max_income DECIMAL(15,2) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_suggested_ranges_name (name),
    CONSTRAINT chk_suggested_ranges_min CHECK (min_income >= 0),
    CONSTRAINT chk_suggested_ranges_max
        CHECK (max_income IS NULL OR max_income > min_income)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS suggested_plans (
    id INT NOT NULL AUTO_INCREMENT,
    range_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(255) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_suggested_plans_range_name (range_id, name),
    CONSTRAINT fk_suggested_plans_range
        FOREIGN KEY (range_id) REFERENCES suggested_income_ranges(id)
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS suggested_plan_items (
    id INT NOT NULL AUTO_INCREMENT,
    plan_id INT NOT NULL,
    category_id INT NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_suggested_items_plan_category (plan_id, category_id),
    KEY idx_suggested_items_category (category_id),
    CONSTRAINT chk_suggested_items_amount CHECK (amount > 0),
    CONSTRAINT fk_suggested_items_plan
        FOREIGN KEY (plan_id) REFERENCES suggested_plans(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_suggested_items_category
        FOREIGN KEY (category_id) REFERENCES categories(id)
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 8. Verify the schema
-- ------------------------------------------------------------

SHOW TABLES;

-- Schema setup complete. Next: run SpendWise_02_Data.sql.
