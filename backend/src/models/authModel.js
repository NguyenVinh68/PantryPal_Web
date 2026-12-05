const db = require("../config/db");

const findUserByEmail = async (email) => {
    const [rows] = await db.query(
        `SELECT id, full_name, email, password_hash, role, account_status, created_at
         FROM users
         WHERE email = ?
         LIMIT 1`,
        [email]
    );

    return rows[0] || null;
};

const findUserById = async (id) => {
    const [rows] = await db.query(
        `SELECT id, full_name, email, role, account_status, created_at
         FROM users
         WHERE id = ?
         LIMIT 1`,
        [id]
    );

    return rows[0] || null;
};

const createUser = async ({ fullName, email, passwordHash }) => {
    const [result] = await db.query(
        `INSERT INTO users (full_name, email, password_hash, role, account_status)
         VALUES (?, ?, ?, 'user', 'active')`,
        [fullName, email, passwordHash]
    );

    return findUserById(result.insertId);
};

module.exports = {
    findUserByEmail,
    findUserById,
    createUser
};
