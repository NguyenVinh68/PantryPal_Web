const friendModel = require("../models/friendModel");

function handleError(res, error, label) {
    if (!error.statusCode) console.error(`${label}:`, error.message);
    return res.status(error.statusCode || 500).json({
        success: false,
        message: error.statusCode ? error.message : "Không thể hoàn tất thao tác bạn bè."
    });
}

const getOverview = async (req, res) => {
    try {
        const data = await friendModel.getOverview(req.user.id);
        return res.status(200).json({ success: true, data });
    } catch (error) {
        return handleError(res, error, "Get friends error");
    }
};

const searchUsers = async (req, res) => {
    try {
        const users = await friendModel.searchUsers(req.user.id, req.query.q);
        return res.status(200).json({ success: true, count: users.length, data: users });
    } catch (error) {
        return handleError(res, error, "Search users error");
    }
};

const sendRequest = async (req, res) => {
    try {
        const data = await friendModel.sendRequest(req.user.id, req.params.id);
        return res.status(200).json({
            success: true,
            message: data.accepted_mutual_request
                ? "Hai bạn đã trở thành bạn bè."
                : "Đã gửi lời mời kết bạn.",
            data
        });
    } catch (error) {
        return handleError(res, error, "Send friend request error");
    }
};

const acceptRequest = async (req, res) => {
    try {
        await friendModel.respondToRequest(req.user.id, req.params.id, true);
        return res.status(200).json({ success: true, message: "Đã chấp nhận lời mời kết bạn." });
    } catch (error) {
        return handleError(res, error, "Accept friend request error");
    }
};

const rejectRequest = async (req, res) => {
    try {
        await friendModel.respondToRequest(req.user.id, req.params.id, false);
        return res.status(200).json({ success: true, message: "Đã từ chối lời mời kết bạn." });
    } catch (error) {
        return handleError(res, error, "Reject friend request error");
    }
};

const removeFriend = async (req, res) => {
    try {
        await friendModel.removeFriendOrCancelRequest(req.user.id, req.params.id);
        return res.status(200).json({ success: true, message: "Đã cập nhật danh sách bạn bè." });
    } catch (error) {
        return handleError(res, error, "Remove friend error");
    }
};

module.exports = { getOverview, searchUsers, sendRequest, acceptRequest, rejectRequest, removeFriend };
