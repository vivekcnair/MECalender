const VenueBooking = require("../models/VenueBooking");
const Club = require("../models/Club");
const Event = require("../models/Event");

const hasConflict = async (venueId, date, startTime, endTime, excludeId = null) => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);

  const filter = {
    venueId,
    date: { $gte: start, $lte: end },
    status: { $in: ["pending_secretary_approval", "pending_approval", "approved"] },
    $or: [
      { startTime: { $lt: endTime }, endTime: { $gt: startTime } },
    ],
  };
  if (excludeId) filter._id = { $ne: excludeId };
  return await VenueBooking.findOne(filter);
};

exports.requestBooking = async (req, res) => {
  try {
    const { venueId, date, startTime, endTime, purpose, eventId, clubId } = req.body;
    let bookingClubId = clubId;

    if (!bookingClubId && eventId) {
      const event = await Event.findById(eventId);
      bookingClubId = event?.clubId;
    }

    if (!bookingClubId && Array.isArray(req.user.clubIds) && req.user.clubIds.length === 1) {
      bookingClubId = req.user.clubIds[0];
    }

    const club = bookingClubId ? await Club.findById(bookingClubId) : null;
    if (!club) return res.status(400).json({ message: "Club must be selected for booking" });

    const isSecretary = club.secretary?.toString() === req.user._id.toString();
    const isMember = Array.isArray(club.members) && club.members.some((id) => id.toString() === req.user._id.toString());
    if (!isSecretary && req.user.role !== "admin" && !isMember) {
      return res.status(403).json({ message: "You are not a member of this club" });
    }

    const conflict = await hasConflict(venueId, date, startTime, endTime);
    if (conflict) return res.status(409).json({ message: "Venue already booked for this time slot" });

    const status = isSecretary || req.user.role === "admin" ? "pending_approval" : "pending_secretary_approval";
    const booking = await VenueBooking.create({
      venueId,
      clubId: bookingClubId,
      date,
      startTime,
      endTime,
      purpose,
      eventId,
      bookedBy: req.user._id,
      status,
    });
    res.status(201).json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getBookings = async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === "club_secretary") {
      const clubs = await Club.find({ secretary: req.user._id }).select("_id");
      filter.clubId = { $in: clubs.map((club) => club._id) };
    } else if (req.user.role === "student") {
      filter.bookedBy = req.user._id;
    }

    const bookings = await VenueBooking.find(filter)
      .populate("venueId", "name")
      .populate("bookedBy", "name")
      .populate("eventId", "title")
      .populate("clubId", "clubName")
      .sort({ date: 1 });
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.approveBooking = async (req, res) => {
  try {
    const booking = await VenueBooking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const club = booking.clubId ? await Club.findById(booking.clubId) : null;
    if (req.user.role === "club_secretary") {
      if (!club || club.secretary?.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "Not authorized to approve this booking" });
      }
      if (booking.status !== "pending_secretary_approval") {
        return res.status(400).json({ message: "Booking cannot be approved at this stage" });
      }
      booking.status = "pending_approval";
    } else if (["faculty_coordinator", "admin"].includes(req.user.role)) {
      if (booking.status !== "pending_approval") {
        return res.status(400).json({ message: "Booking cannot be approved at this stage" });
      }
      booking.status = "approved";
    } else {
      return res.status(403).json({ message: "Not authorized" });
    }

    booking.approvedBy = req.user._id;
    await booking.save();
    req.app.get("io").emit("booking:approved", booking);
    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.rejectBooking = async (req, res) => {
  try {
    const booking = await VenueBooking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const club = booking.clubId ? await Club.findById(booking.clubId) : null;
    if (req.user.role === "club_secretary") {
      if (!club || club.secretary?.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "Not authorized to reject this booking" });
      }
      if (booking.status !== "pending_secretary_approval") {
        return res.status(400).json({ message: "Booking cannot be rejected at this stage" });
      }
    } else if (["faculty_coordinator", "admin"].includes(req.user.role)) {
      if (booking.status !== "pending_approval") {
        return res.status(400).json({ message: "Booking cannot be rejected at this stage" });
      }
    } else {
      return res.status(403).json({ message: "Not authorized" });
    }

    booking.status = "rejected";
    booking.rejectionReason = req.body.reason || "Rejected";
    booking.approvedBy = req.user._id;
    await booking.save();
    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
