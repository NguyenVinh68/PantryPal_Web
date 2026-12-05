const express = require("express");
const router = express.Router();

const friendController = require("../controllers/friendController");
const authMiddleware = require("../middleware/authMiddleware");

router.use(authMiddleware);
router.get("/", friendController.getOverview);
router.get("/search", friendController.searchUsers);
router.post("/:id/requests", friendController.sendRequest);
router.post("/:id/accept", friendController.acceptRequest);
router.post("/:id/reject", friendController.rejectRequest);
router.delete("/:id", friendController.removeFriend);

module.exports = router;
