const express = require("express");
const router = express.Router();

const aiController = require("../controllers/aiController");
const authMiddleware = require("../middleware/authMiddleware");

router.use(authMiddleware);
router.get("/status", aiController.getStatus);
router.post("/suggestions", aiController.suggestMeals);
router.post("/chat", aiController.chat);

module.exports = router;
