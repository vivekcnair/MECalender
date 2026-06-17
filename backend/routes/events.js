const router = require("express").Router();
const {
  getEvents, getEventById, createEvent, updateEvent, deleteEvent, approveEvent, rejectEvent,
} = require("../controllers/eventController");
const { protect, authorize } = require("../middleware/auth");
const upload = require("../middleware/upload");

router.get("/", getEvents);
router.get("/:id", getEventById);
router.post("/", protect, upload.single("poster"), createEvent);
router.put("/:id", protect, upload.single("poster"), updateEvent);
router.delete("/:id", protect, deleteEvent);
router.patch("/:id/approve", protect, approveEvent);
router.patch("/:id/reject", protect, rejectEvent);

module.exports = router;
