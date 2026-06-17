const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: true },
    date: { type: Date, required: true },
    endDate: { type: Date },
    venue: { type: mongoose.Schema.Types.ObjectId, ref: "Venue" },
    venueBookingId: { type: mongoose.Schema.Types.ObjectId, ref: "VenueBooking" },
    poster: { type: String },
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    registrationLink: { type: String },
    registrationDeadline: { type: Date },
    maxParticipants: { type: Number },
    status: {
      type: String,
      enum: ["draft", "pending_secretary_approval", "pending_approval", "approved", "cancelled", "completed", "rejected"],
      default: "draft",
    },
    category: {
      type: String,
      enum: ["technical", "cultural", "sports", "academic", "workshop", "seminar", "other"],
      default: "other",
    },
    tags: [String],
    isPublic: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Event", eventSchema);
