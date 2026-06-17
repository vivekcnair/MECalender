const Event = require("../models/Event");
const Club = require("../models/Club");

const isClubMember = (user, club) => {
  if (!club) return false;
  if (club.secretary?.toString() === user._id.toString()) return true;
  if (Array.isArray(user.clubIds) && user.clubIds.some((id) => id.toString() === club._id.toString())) return true;
  if (Array.isArray(club.members) && club.members.some((id) => id.toString() === user._id.toString())) return true;
  return false;
};

exports.getEvents = async (req, res) => {
  try {
    const { club, category, status, start, end, search } = req.query;
    const filter = {};
    if (club) filter.clubId = club;
    if (category) filter.category = category;
    if (status) filter.status = status;
    else filter.status = "approved";
    if (start || end) {
      filter.date = {};
      if (start) filter.date.$gte = new Date(start);
      if (end) filter.date.$lte = new Date(end);
    }
    if (search) filter.title = { $regex: search, $options: "i" };

    const events = await Event.find(filter)
      .populate("clubId", "clubName category")
      .populate("venue", "name capacity")
      .sort({ date: 1 });
    res.json(events);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getEventById = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate("clubId", "clubName description logo")
      .populate("venue", "name capacity facilities location")
      .populate("organizer", "name email");
    if (!event) return res.status(404).json({ message: "Event not found" });
    res.json(event);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createEvent = async (req, res) => {
  try {
    let clubId = req.body.clubId;
    if (!clubId && Array.isArray(req.user.clubIds) && req.user.clubIds.length === 1) {
      clubId = req.user.clubIds[0];
    }

    const secretaryClubs = await Club.find({ secretary: req.user._id }).select("_id");
    if (!clubId && req.user.role === "club_secretary" && secretaryClubs.length === 1) {
      clubId = secretaryClubs[0]._id;
    }

    if (!clubId) {
      return res.status(400).json({ message: "Club must be selected" });
    }

    const club = await Club.findById(clubId);
    if (!club) return res.status(404).json({ message: "Club not found" });

    const isSecretary = club.secretary?.toString() === req.user._id.toString();
    const isMember = isClubMember(req.user, club);
    if (!isSecretary && req.user.role !== "admin" && !isMember) {
      return res.status(403).json({ message: "You are not a member of this club" });
    }

    const poster = req.file ? `/uploads/${req.file.filename}` : null;
    const status = isSecretary || req.user.role === "admin" ? "pending_approval" : "pending_secretary_approval";
    const event = await Event.create({ ...req.body, clubId, organizer: req.user._id, poster, status });
    const io = req.app.get("io");
    io.emit("event:new", event);
    res.status(201).json(event);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (event.organizer.toString() !== req.user._id.toString() && req.user.role !== "admin")
      return res.status(403).json({ message: "Not authorized" });
    if (req.file) req.body.poster = `/uploads/${req.file.filename}`;
    const updated = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true });
    req.app.get("io").emit("event:updated", updated);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (event.organizer.toString() !== req.user._id.toString() && req.user.role !== "admin")
      return res.status(403).json({ message: "Not authorized" });
    await event.deleteOne();
    res.json({ message: "Event deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.approveEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    if (req.user.role === "club_secretary") {
      const club = await Club.findById(event.clubId);
      if (!club || club.secretary?.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "Not authorized to approve this event" });
      }
      if (event.status !== "pending_secretary_approval") {
        return res.status(400).json({ message: "Event cannot be approved at this stage" });
      }
      event.status = "pending_approval";
    } else if (["faculty_coordinator", "admin"].includes(req.user.role)) {
      if (event.status !== "pending_approval") {
        return res.status(400).json({ message: "Event cannot be approved at this stage" });
      }
      event.status = "approved";
    } else {
      return res.status(403).json({ message: "Not authorized" });
    }

    await event.save();
    req.app.get("io").emit("event:approved", event);
    res.json(event);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.rejectEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    if (req.user.role === "club_secretary") {
      const club = await Club.findById(event.clubId);
      if (!club || club.secretary?.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "Not authorized to reject this event" });
      }
      if (event.status !== "pending_secretary_approval") {
        return res.status(400).json({ message: "Event cannot be rejected at this stage" });
      }
    } else if (["faculty_coordinator", "admin"].includes(req.user.role)) {
      if (event.status !== "pending_approval") {
        return res.status(400).json({ message: "Event cannot be rejected at this stage" });
      }
    } else {
      return res.status(403).json({ message: "Not authorized" });
    }

    event.status = "rejected";
    await event.save();
    res.json(event);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
