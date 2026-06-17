const router = require("express").Router();
const { getVenues, createVenue, getVenueSchedule } = require("../controllers/venueController");
const { protect, authorize } = require("../middleware/auth");

router.get("/", getVenues);
router.post("/", protect, authorize("admin", "faculty_coordinator"), createVenue);
router.get("/:id/schedule", protect, getVenueSchedule);

module.exports = router;
