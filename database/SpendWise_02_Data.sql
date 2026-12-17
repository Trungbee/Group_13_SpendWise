-- ============================================================
-- SpendWise - 02 Data
-- ============================================================
-- Inserts the starter data: 14 categories, a default admin account and the
-- suggested budget plans.
-- Run SpendWise_01_Schema.sql first.
--
-- Safe to run more than once: categories use INSERT IGNORE, the admin account
-- is only added if it does not exist yet, and the suggested budget data is
-- only inserted while its tables are empty.
-- ============================================================

SET NAMES utf8mb4;
USE spendwise;

-- ------------------------------------------------------------
-- 1. Starter categories
-- ------------------------------------------------------------
-- INSERT IGNORE avoids adding duplicates if this section is run again.

INSERT IGNORE INTO categories (name, type) VALUES
    ('Salary', 'income'),
    ('Business', 'income'),
    ('Investment', 'income'),
    ('Gift', 'income'),
    ('Other Income', 'income'),
    ('Food', 'expense'),
    ('Transportation', 'expense'),
    ('Housing', 'expense'),
    ('Utilities', 'expense'),
    ('Shopping', 'expense'),
    ('Healthcare', 'expense'),
    ('Entertainment', 'expense'),
    ('Education', 'expense'),
    ('Other Expense', 'expense');

-- ------------------------------------------------------------
-- 2. Default admin account (development only)
-- ------------------------------------------------------------
-- Email:    admin@gmail.com
-- Password: Admin12345
-- The password is stored as a bcrypt hash (cost 10), the same way the app
-- stores it. Skipped if the email or the username "admin" is already taken.
-- IMPORTANT: this password is public in the repository. Change it (Profile
-- page) or delete this account before using the database anywhere real.

INSERT INTO users (username, email, password_hash, role, status)
SELECT 'admin', 'admin@gmail.com',
       '$2b$10$fijsFIwGNl38vewXuGJ8qOryDPyEgi4gS5HOdPA/yJcn4k.8kssSe',
       'admin', 'active'
WHERE NOT EXISTS (
    SELECT 1 FROM users
    WHERE email = 'admin@gmail.com' OR username = 'admin'
);

-- ------------------------------------------------------------
-- 3. Suggested budgets
-- ------------------------------------------------------------
-- Only inserted while the tables are empty.
-- Amounts are monthly, in VND. Admins can edit all of this in the app.

INSERT INTO suggested_income_ranges (name, min_income, max_income)
SELECT name, min_income, max_income FROM (
    SELECT 'Under 10 million' AS name, 0 AS min_income, 10000000 AS max_income UNION ALL
    SELECT '10 - 20 million' AS name, 10000000 AS min_income, 20000000 AS max_income UNION ALL
    SELECT '20 - 40 million' AS name, 20000000 AS min_income, 40000000 AS max_income UNION ALL
    SELECT 'Over 40 million' AS name, 40000000 AS min_income, NULL AS max_income
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM suggested_income_ranges);

INSERT INTO suggested_plans (range_id, name, description)
SELECT r.id, seed.name, seed.description FROM (
    SELECT 'Under 10 million' AS range_name, 'Essentials first' AS name, 'Covers the basics and keeps a cushion for saving.' AS description UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Balanced' AS name, 'A comfortable split between needs, wants and savings.' AS description UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Save more' AS name, 'Tighter spending on wants to build savings faster.' AS description UNION ALL
    SELECT '20 - 40 million' AS range_name, 'Balanced' AS name, 'Room for lifestyle spending while housing stays in check.' AS description UNION ALL
    SELECT 'Over 40 million' AS range_name, 'Balanced' AS name, 'Higher living costs with a strong savings margin.' AS description
) AS seed
JOIN suggested_income_ranges r ON r.name = seed.range_name COLLATE utf8mb4_unicode_ci
WHERE NOT EXISTS (SELECT 1 FROM suggested_plans);

INSERT INTO suggested_plan_items (plan_id, category_id, amount)
SELECT p.id, c.id, seed.amount FROM (
    SELECT 'Under 10 million' AS range_name, 'Essentials first' AS plan_name, 'Food' AS category_name, 2200000 AS amount UNION ALL
    SELECT 'Under 10 million' AS range_name, 'Essentials first' AS plan_name, 'Transportation' AS category_name, 700000 AS amount UNION ALL
    SELECT 'Under 10 million' AS range_name, 'Essentials first' AS plan_name, 'Housing' AS category_name, 2000000 AS amount UNION ALL
    SELECT 'Under 10 million' AS range_name, 'Essentials first' AS plan_name, 'Utilities' AS category_name, 500000 AS amount UNION ALL
    SELECT 'Under 10 million' AS range_name, 'Essentials first' AS plan_name, 'Shopping' AS category_name, 300000 AS amount UNION ALL
    SELECT 'Under 10 million' AS range_name, 'Essentials first' AS plan_name, 'Healthcare' AS category_name, 300000 AS amount UNION ALL
    SELECT 'Under 10 million' AS range_name, 'Essentials first' AS plan_name, 'Entertainment' AS category_name, 300000 AS amount UNION ALL
    SELECT 'Under 10 million' AS range_name, 'Essentials first' AS plan_name, 'Education' AS category_name, 200000 AS amount UNION ALL
    SELECT 'Under 10 million' AS range_name, 'Essentials first' AS plan_name, 'Other Expense' AS category_name, 200000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Balanced' AS plan_name, 'Food' AS category_name, 3500000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Balanced' AS plan_name, 'Transportation' AS category_name, 1200000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Balanced' AS plan_name, 'Housing' AS category_name, 3500000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Balanced' AS plan_name, 'Utilities' AS category_name, 800000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Balanced' AS plan_name, 'Shopping' AS category_name, 1000000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Balanced' AS plan_name, 'Healthcare' AS category_name, 600000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Balanced' AS plan_name, 'Entertainment' AS category_name, 800000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Balanced' AS plan_name, 'Education' AS category_name, 600000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Balanced' AS plan_name, 'Other Expense' AS category_name, 500000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Save more' AS plan_name, 'Food' AS category_name, 3000000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Save more' AS plan_name, 'Transportation' AS category_name, 1000000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Save more' AS plan_name, 'Housing' AS category_name, 3500000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Save more' AS plan_name, 'Utilities' AS category_name, 700000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Save more' AS plan_name, 'Shopping' AS category_name, 500000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Save more' AS plan_name, 'Healthcare' AS category_name, 500000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Save more' AS plan_name, 'Entertainment' AS category_name, 400000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Save more' AS plan_name, 'Education' AS category_name, 500000 AS amount UNION ALL
    SELECT '10 - 20 million' AS range_name, 'Save more' AS plan_name, 'Other Expense' AS category_name, 300000 AS amount UNION ALL
    SELECT '20 - 40 million' AS range_name, 'Balanced' AS plan_name, 'Food' AS category_name, 5000000 AS amount UNION ALL
    SELECT '20 - 40 million' AS range_name, 'Balanced' AS plan_name, 'Transportation' AS category_name, 2000000 AS amount UNION ALL
    SELECT '20 - 40 million' AS range_name, 'Balanced' AS plan_name, 'Housing' AS category_name, 7000000 AS amount UNION ALL
    SELECT '20 - 40 million' AS range_name, 'Balanced' AS plan_name, 'Utilities' AS category_name, 1200000 AS amount UNION ALL
    SELECT '20 - 40 million' AS range_name, 'Balanced' AS plan_name, 'Shopping' AS category_name, 2500000 AS amount UNION ALL
    SELECT '20 - 40 million' AS range_name, 'Balanced' AS plan_name, 'Healthcare' AS category_name, 1200000 AS amount UNION ALL
    SELECT '20 - 40 million' AS range_name, 'Balanced' AS plan_name, 'Entertainment' AS category_name, 2000000 AS amount UNION ALL
    SELECT '20 - 40 million' AS range_name, 'Balanced' AS plan_name, 'Education' AS category_name, 1500000 AS amount UNION ALL
    SELECT '20 - 40 million' AS range_name, 'Balanced' AS plan_name, 'Other Expense' AS category_name, 1000000 AS amount UNION ALL
    SELECT 'Over 40 million' AS range_name, 'Balanced' AS plan_name, 'Food' AS category_name, 7000000 AS amount UNION ALL
    SELECT 'Over 40 million' AS range_name, 'Balanced' AS plan_name, 'Transportation' AS category_name, 3000000 AS amount UNION ALL
    SELECT 'Over 40 million' AS range_name, 'Balanced' AS plan_name, 'Housing' AS category_name, 12000000 AS amount UNION ALL
    SELECT 'Over 40 million' AS range_name, 'Balanced' AS plan_name, 'Utilities' AS category_name, 2000000 AS amount UNION ALL
    SELECT 'Over 40 million' AS range_name, 'Balanced' AS plan_name, 'Shopping' AS category_name, 5000000 AS amount UNION ALL
    SELECT 'Over 40 million' AS range_name, 'Balanced' AS plan_name, 'Healthcare' AS category_name, 2500000 AS amount UNION ALL
    SELECT 'Over 40 million' AS range_name, 'Balanced' AS plan_name, 'Entertainment' AS category_name, 4000000 AS amount UNION ALL
    SELECT 'Over 40 million' AS range_name, 'Balanced' AS plan_name, 'Education' AS category_name, 3000000 AS amount UNION ALL
    SELECT 'Over 40 million' AS range_name, 'Balanced' AS plan_name, 'Other Expense' AS category_name, 2000000 AS amount
) AS seed
JOIN suggested_income_ranges r ON r.name = seed.range_name COLLATE utf8mb4_unicode_ci
JOIN suggested_plans p ON p.range_id = r.id AND p.name = seed.plan_name COLLATE utf8mb4_unicode_ci
JOIN categories c ON c.name = seed.category_name COLLATE utf8mb4_unicode_ci AND c.type = 'expense'
WHERE NOT EXISTS (SELECT 1 FROM suggested_plan_items);

-- ------------------------------------------------------------
-- 4. Verify the data
-- ------------------------------------------------------------

SELECT id, username, email, role, status
FROM users;

SELECT id, name, type
FROM categories
ORDER BY type, name;

SELECT r.name AS income_range, p.name AS plan, COUNT(i.id) AS categories, SUM(i.amount) AS total
FROM suggested_income_ranges r
JOIN suggested_plans p ON p.range_id = r.id
LEFT JOIN suggested_plan_items i ON i.plan_id = p.id
GROUP BY r.id, p.id
ORDER BY r.min_income, p.name;

-- Data setup complete.
