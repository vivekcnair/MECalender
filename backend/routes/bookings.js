const router = require("express").Router();
const { requestBooking, getBookings, approveBooking, rejectBooking } = require("../controllers/bookingController");
const { protect } = require("../middleware/auth");

router.post("/", protect, requestBooking);
router.get("/", protect, getBookings);
router.patch("/:id/approve", protect, approveBooking);
router.patch("/:id/reject", protect, rejectBooking);

module.exports = router;
