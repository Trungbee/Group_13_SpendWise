const pool = require('../config/db');

// ---------- Daily scan usage ----------

const getTodayUsage = async (userId) => {
    const [rows] = await pool.execute(
        'SELECT scans FROM sms_scan_usage WHERE user_id = ? AND usage_date = CURDATE()',
        [userId]
    );

    return rows[0] ? rows[0].scans : 0;
};

// Add (or, with a negative number, give back) scans for today
const addUsage = async (userId, count) => {
    await pool.execute(
        `INSERT INTO sms_scan_usage (user_id, usage_date, scans)
         VALUES (?, CURDATE(), GREATEST(?, 0))
         ON DUPLICATE KEY UPDATE scans = GREATEST(scans + ?, 0)`,
        [userId, count, count]
    );
};

// ---------- Duplicate checks ----------

// Which of these fingerprints are already saved for this user?
const findExistingFingerprints = async (userId, fingerprints) => {
    if (fingerprints.length === 0) {
        return new Set();
    }

    const placeholders = fingerprints.map(() => '?').join(', ');

    const [rows] = await pool.execute(
        `SELECT source_fingerprint
         FROM transactions
         WHERE user_id = ? AND source_fingerprint IN (${placeholders})`,
        [userId, ...fingerprints]
    );

    return new Set(rows.map((row) => row.source_fingerprint));
};

// Transactions with the same type, amount and date (including ones typed in by hand)
const countSameDayMatches = async (userId, type, amount, date) => {
    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM transactions
         WHERE user_id = ? AND type = ? AND amount = ? AND transaction_date = ?`,
        [userId, type, amount, date]
    );

    return rows[0].total;
};

// ---------- Saving ----------

// Insert all items in one database transaction.
// An item whose fingerprint already exists is skipped, not an error.
const createMany = async (userId, items) => {
    const connection = await pool.getConnection();

    const createdIds = [];
    let skipped = 0;

    try {
        await connection.beginTransaction();

        for (const item of items) {
            try {
                const [result] = await connection.execute(
                    `INSERT INTO transactions
                        (user_id, category_id, type, amount, description,
                         transaction_date, sms_datetime, source_fingerprint)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        userId,
                        item.categoryId,
                        item.type,
                        item.amount,
                        item.description,
                        item.transactionDate,
                        item.smsDatetime,
                        item.fingerprint
                    ]
                );

                createdIds.push(result.insertId);
            } catch (error) {
                if (error.code === 'ER_DUP_ENTRY') {
                    skipped += 1;
                    continue;
                }

                throw error;
            }
        }

        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }

    return { createdIds, skipped };
};

module.exports = {
    getTodayUsage,
    addUsage,
    findExistingFingerprints,
    countSameDayMatches,
    createMany
};
