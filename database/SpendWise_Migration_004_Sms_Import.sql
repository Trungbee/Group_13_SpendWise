-- ------------------------------------------------------------
-- Migration 004: import transactions from SMS screenshots
-- ------------------------------------------------------------
-- Run this ONCE on an existing spendwise database.
--
-- sms_datetime:        exact time printed on the SMS (transaction_date is a DATE only)
-- source_fingerprint:  hash of user + type + amount + SMS date/time. The unique
--                      key means the same SMS can never be saved twice, even if
--                      the user double-clicks or uploads overlapping screenshots.
--                      Manually entered transactions keep it NULL (NULLs never clash).
-- sms_scan_usage:      how many screenshots a user scanned per day (free AI quota is shared)

USE spendwise;

ALTER TABLE transactions
    ADD COLUMN sms_datetime DATETIME NULL AFTER transaction_date,
    ADD COLUMN source_fingerprint CHAR(64) NULL AFTER sms_datetime,
    ADD UNIQUE KEY uq_transactions_user_fingerprint (user_id, source_fingerprint);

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

DESCRIBE transactions;
