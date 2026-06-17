const router = require("express").Router();
const { registerForEvent, getMyRegistrations, getEventRegistrations, markAttendance } = require("../controllers/registrationController");
const { protect, authorize } = require("../middleware/auth");

router.post("/:eventId", protect, registerForEvent);
router.get("/my", protect, getMyRegistrations);
router.get("/event/:eventId", protect, authorize("club_secretary", "admin"), getEventRegistrations);
router.patch("/event/:eventId/attend", protect, authorize("club_secretary", "admin"), markAttendance);

module.exports = router;
