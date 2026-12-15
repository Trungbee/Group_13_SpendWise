-- ------------------------------------------------------------
-- Migration 003: email verification for sign up
-- ------------------------------------------------------------
-- Sign ups are held in this table until the user enters the code that was
-- emailed to them. Only then is a row created in `users`.
-- Run this ONCE on an existing spendwise database.

USE spendwise;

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

DESCRIBE email_verifications;
