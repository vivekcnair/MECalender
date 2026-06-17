const Registration = require("../models/Registration");
const Event = require("../models/Event");
const QRCode = require("qrcode");

exports.registerForEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ message: "Event not found" });

    const existing = await Registration.findOne({ studentId: req.user._id, eventId: event._id });
    if (existing) return res.status(400).json({ message: "Already registered" });

    const count = await Registration.countDocuments({ eventId: event._id });
    if (event.maxParticipants && count >= event.maxParticipants)
      return res.status(400).json({ message: "Event is full" });

    const qrCode = await QRCode.toDataURL(
      JSON.stringify({ userId: req.user._id, eventId: event._id })
    );
    const reg = await Registration.create({ studentId: req.user._id, eventId: event._id, qrCode });
    res.status(201).json(reg);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getMyRegistrations = async (req, res) => {
  try {
    const regs = await Registration.find({ studentId: req.user._id })
      .populate("eventId", "title date venue status");
    res.json(regs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getEventRegistrations = async (req, res) => {
  try {
    const regs = await Registration.find({ eventId: req.params.eventId })
      .populate("studentId", "name email");
    res.json(regs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.markAttendance = async (req, res) => {
  try {
    const reg = await Registration.findOneAndUpdate(
      { studentId: req.body.studentId, eventId: req.params.eventId },
      { attended: true },
      { new: true }
    );
    if (!reg) return res.status(404).json({ message: "Registration not found" });
    res.json(reg);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
