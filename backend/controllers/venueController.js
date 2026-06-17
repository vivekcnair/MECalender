const Venue = require("../models/Venue");
const VenueBooking = require("../models/VenueBooking");

exports.getVenues = async (req, res) => {
  try {
    const venues = await Venue.find({ isActive: true });
    res.json(venues);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createVenue = async (req, res) => {
  try {
    const venue = await Venue.create(req.body);
    res.status(201).json(venue);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getVenueSchedule = async (req, res) => {
  try {
    const { date } = req.query;
    const filter = { venueId: req.params.id, status: "approved" };
    if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      filter.date = { $gte: start, $lte: end };
    }
    const bookings = await VenueBooking.find(filter).populate("bookedBy", "name").populate("eventId", "title");
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
