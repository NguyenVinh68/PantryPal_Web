const mysql = require("mysql2/promise");
require("dotenv").config();

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT) || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    allowPublicKeyRetrieval: true,
    // Trả cột DATE về dạng "YYYY-MM-DD" thay vì Date (tránh lệch 1 ngày do múi giờ UTC+7)
    dateStrings: ["DATE"],
    ...(process.env.DB_SSL?.trim().toLowerCase() === "true"
        ? { ssl: { minVersion: "TLSv1.2" } }
        : {})
});

module.exports = db;
