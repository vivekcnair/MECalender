const mongoose = require("mongoose");

const clubSchema = new mongoose.Schema(
  {
    clubName: { type: String, required: true, unique: true, trim: true },
    description: { type: String },
    secretary: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    logo: { type: String },
    category: {
      type: String,
      enum: ["technical", "cultural", "sports", "academic", "other"],
      default: "other",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Club", clubSchema);
