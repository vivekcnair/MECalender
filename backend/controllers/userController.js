const User = require("../models/User");

exports.getProfile = async (req, res) => {
  res.json(req.user);
};

exports.toggleBookmark = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const eventId = req.params.eventId;
    const idx = user.bookmarkedEvents.indexOf(eventId);
    if (idx === -1) user.bookmarkedEvents.push(eventId);
    else user.bookmarkedEvents.splice(idx, 1);
    await user.save();
    res.json({ bookmarkedEvents: user.bookmarkedEvents });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getBookmarks = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate(
      "bookmarkedEvents",
      "title date venue status clubId"
    );
    res.json(user.bookmarkedEvents);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateUserRole = async (req, res) => {
  try {
    const { role, email } = req.body;
    const allowedRoles = ["student", "faculty_coordinator", "club_secretary"];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const query = req.params.id ? { _id: req.params.id } : email ? { email: email.toLowerCase() } : null;
    if (!query) return res.status(400).json({ message: "Provide user id or email" });

    const targetUser = await User.findOne(query);
    if (!targetUser) return res.status(404).json({ message: "User not found" });

    if (role === "faculty_coordinator") {
      if (!["faculty_coordinator", "admin"].includes(req.user.role)) {
        return res.status(403).json({ message: "Not authorized to promote to faculty" });
      }
      if (targetUser.role !== "student") {
        return res.status(400).json({ message: "Only students can be upgraded to faculty" });
      }
      targetUser.role = "faculty_coordinator";
    } else if (role === "club_secretary") {
      if (req.user.role !== "admin") {
        return res.status(403).json({ message: "Only admin can assign club secretary" });
      }
      if (targetUser.role !== "student") {
        return res.status(400).json({ message: "Only students can be upgraded to secretary" });
      }
      targetUser.role = "club_secretary";
    } else if (role === "student") {
      if (req.user.role !== "admin") {
        return res.status(403).json({ message: "Only admin can downgrade to student" });
      }
      targetUser.role = "student";
    }

    await targetUser.save();
    res.json({
      _id: targetUser._id,
      name: targetUser.name,
      email: targetUser.email,
      role: targetUser.role,
      clubId: targetUser.clubId,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
