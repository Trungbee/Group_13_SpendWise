-- ------------------------------------------------------------
-- Migration 005: suggested budgets
-- ------------------------------------------------------------
-- Admins define income ranges, each with premade budget plans (a monthly
-- amount per expense category). Users can import a plan into their own budgets.
-- Run this ONCE on an existing spendwise database.
--
-- suggested_income_ranges  e.g. "10 - 20 million" (min inclusive, max exclusive;
--                          max NULL = no upper limit)
-- suggested_plans          a named plan inside a range
-- suggested_plan_items     the amount suggested for one category in a plan
--
-- Deleting a range deletes its plans and their items. Deleting a category
-- removes it from any plan that listed it.

USE spendwise;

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
-- Starter data (only inserted while the tables are empty).
-- Amounts are monthly, in VND. Admins can edit all of this in the app.
-- ------------------------------------------------------------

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

SELECT r.name AS income_range, p.name AS plan, COUNT(i.id) AS categories, SUM(i.amount) AS total
FROM suggested_income_ranges r
JOIN suggested_plans p ON p.range_id = r.id
LEFT JOIN suggested_plan_items i ON i.plan_id = p.id
GROUP BY r.id, p.id
ORDER BY r.min_income, p.name;
