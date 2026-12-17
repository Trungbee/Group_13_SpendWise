const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    // Cloud databases (e.g. TiDB Cloud) require an encrypted connection.
    // Set DB_SSL=true in the environment to turn it on; leave it unset locally.
    ssl: process.env.DB_SSL === 'true'
        ? { minVersion: 'TLSv1.2', rejectUnauthorized: true }
        : undefined,

    // Return DATE columns as 'YYYY-MM-DD' strings. As Date objects they would be
    // sent as UTC and land on the previous day in Vietnam (UTC+7).
    dateStrings: ['DATE'],

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = pool;