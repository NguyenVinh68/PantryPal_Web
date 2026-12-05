const db = require("../config/db");

function parseUserId(value) {
    const userId = Number(value);
    if (!Number.isInteger(userId) || userId <= 0) {
        const error = new Error("Tài khoản không hợp lệ.");
        error.statusCode = 400;
        throw error;
    }
    return userId;
}

function getPair(userId, otherUserId) {
    const currentId = parseUserId(userId);
    const otherId = parseUserId(otherUserId);
    if (currentId === otherId) {
        const error = new Error("Bạn không thể kết bạn với chính mình.");
        error.statusCode = 400;
        throw error;
    }
    return [Math.min(currentId, otherId), Math.max(currentId, otherId)];
}

function relationStatus(row, userId) {
    if (!row.status) return "none";
    if (row.status === "accepted") return "friends";
    if (row.status === "pending") {
        return Number(row.requested_by) === Number(userId) ? "outgoing" : "incoming";
    }
    return "none";
}

const getOverview = async (userId) => {
    const id = parseUserId(userId);
    const [friends] = await db.query(
        `SELECT u.id, u.full_name, f.updated_at AS connected_at
         FROM friendships f
         INNER JOIN users u
            ON u.id = CASE WHEN f.user_low_id = ? THEN f.user_high_id ELSE f.user_low_id END
         WHERE (f.user_low_id = ? OR f.user_high_id = ?)
            AND f.status = 'accepted'
            AND u.account_status = 'active'
         ORDER BY u.full_name ASC`,
        [id, id, id]
    );

    const [incoming] = await db.query(
        `SELECT u.id, u.full_name, f.created_at AS requested_at
         FROM friendships f
         INNER JOIN users u ON u.id = f.requested_by
         WHERE (f.user_low_id = ? OR f.user_high_id = ?)
            AND f.status = 'pending'
            AND f.requested_by <> ?
            AND u.account_status = 'active'
         ORDER BY f.created_at DESC`,
        [id, id, id]
    );

    const [outgoing] = await db.query(
        `SELECT u.id, u.full_name, f.created_at AS requested_at
         FROM friendships f
         INNER JOIN users u
            ON u.id = CASE WHEN f.user_low_id = ? THEN f.user_high_id ELSE f.user_low_id END
         WHERE (f.user_low_id = ? OR f.user_high_id = ?)
            AND f.status = 'pending'
            AND f.requested_by = ?
            AND u.account_status = 'active'
         ORDER BY f.created_at DESC`,
        [id, id, id, id]
    );

    return { friends, incoming, outgoing };
};

const searchUsers = async (userId, search) => {
    const id = parseUserId(userId);
    const query = String(search || "").trim();
    if (query.length < 2) return [];

    const pattern = `%${query.slice(0, 100)}%`;
    const [rows] = await db.query(
        `SELECT u.id, u.full_name, f.status, f.requested_by
         FROM users u
         LEFT JOIN friendships f
            ON f.user_low_id = LEAST(u.id, ?)
            AND f.user_high_id = GREATEST(u.id, ?)
         WHERE u.id <> ?
            AND u.account_status = 'active'
            AND (u.full_name LIKE ? OR u.email LIKE ?)
         ORDER BY u.full_name ASC
         LIMIT 20`,
        [id, id, id, pattern, pattern]
    );

    return rows.map(({ status, requested_by, ...user }) => ({
        ...user,
        friendship_status: relationStatus({ status, requested_by }, id)
    }));
};

const sendRequest = async (userId, otherUserId) => {
    const id = parseUserId(userId);
    const [lowId, highId] = getPair(id, otherUserId);
    const [users] = await db.query(
        "SELECT id FROM users WHERE id = ? AND account_status = 'active' LIMIT 1",
        [Number(otherUserId)]
    );
    if (users.length === 0) {
        const error = new Error("Không tìm thấy người dùng đang hoạt động.");
        error.statusCode = 404;
        throw error;
    }

    const [rows] = await db.query(
        "SELECT status, requested_by FROM friendships WHERE user_low_id = ? AND user_high_id = ? LIMIT 1",
        [lowId, highId]
    );
    const relation = rows[0];

    if (relation?.status === "accepted") {
        const error = new Error("Hai bạn đã là bạn bè.");
        error.statusCode = 409;
        throw error;
    }
    if (relation?.status === "pending" && Number(relation.requested_by) === id) {
        const error = new Error("Lời mời kết bạn đã được gửi.");
        error.statusCode = 409;
        throw error;
    }
    if (relation?.status === "pending") {
        await db.query(
            "UPDATE friendships SET status = 'accepted' WHERE user_low_id = ? AND user_high_id = ?",
            [lowId, highId]
        );
        return { friendship_status: "friends", accepted_mutual_request: true };
    }
    if (relation?.status === "rejected") {
        await db.query(
            "UPDATE friendships SET requested_by = ?, status = 'pending', created_at = CURRENT_TIMESTAMP WHERE user_low_id = ? AND user_high_id = ?",
            [id, lowId, highId]
        );
    } else {
        await db.query(
            "INSERT INTO friendships (user_low_id, user_high_id, requested_by, status) VALUES (?, ?, ?, 'pending')",
            [lowId, highId, id]
        );
    }
    return { friendship_status: "outgoing" };
};

const respondToRequest = async (userId, otherUserId, accepted) => {
    const id = parseUserId(userId);
    const [lowId, highId] = getPair(id, otherUserId);
    const [result] = await db.query(
        `UPDATE friendships
         SET status = ?
         WHERE user_low_id = ? AND user_high_id = ?
            AND status = 'pending' AND requested_by <> ?`,
        [accepted ? "accepted" : "rejected", lowId, highId, id]
    );
    if (result.affectedRows === 0) {
        const error = new Error("Không tìm thấy lời mời kết bạn đang chờ.");
        error.statusCode = 404;
        throw error;
    }
    return { friendship_status: accepted ? "friends" : "none" };
};

const removeFriendOrCancelRequest = async (userId, otherUserId) => {
    const id = parseUserId(userId);
    const [lowId, highId] = getPair(id, otherUserId);
    const [result] = await db.query(
        `DELETE FROM friendships
         WHERE user_low_id = ? AND user_high_id = ?
            AND (status = 'accepted' OR (status = 'pending' AND requested_by = ?))`,
        [lowId, highId, id]
    );
    if (result.affectedRows === 0) {
        const error = new Error("Không tìm thấy bạn bè hoặc lời mời đang chờ.");
        error.statusCode = 404;
        throw error;
    }
};

module.exports = {
    getOverview,
    searchUsers,
    sendRequest,
    respondToRequest,
    removeFriendOrCancelRequest
};
