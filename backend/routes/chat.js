const router = require("express").Router();
const { handleChat } = require("../controllers/chatController");
const { protect } = require("../middleware/auth");

router.post("/", protect, handleChat);

module.exports = router;
