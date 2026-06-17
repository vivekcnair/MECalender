const mongoose = require("mongoose");

const venueBookingSchema = new mongoose.Schema(
  {
    venueId: { type: mongoose.Schema.Types.ObjectId, ref: "Venue", required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event" },
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club" },
    date: { type: Date, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    bookedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    purpose: { type: String },
    status: {
      type: String,
      enum: ["pending_secretary_approval", "pending_approval", "approved", "rejected", "cancelled"],
      default: "pending_secretary_approval",
    },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    rejectionReason: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model("VenueBooking", venueBookingSchema);
