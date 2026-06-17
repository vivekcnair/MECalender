const Club = require("../models/Club");
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const User = require("../models/User");

exports.getClubs = async (req, res) => {
  try {
    const clubs = await Club.find()
      .populate("secretary", "name email role")
      .populate("members", "name email role");
    res.json(clubs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createClub = async (req, res) => {
  try {
    const { secretaryEmail, ...clubData } = req.body;
    const club = await Club.create(clubData);

    if (secretaryEmail) {
      const secretary = await User.findOne({ email: secretaryEmail.toLowerCase() });
      if (!secretary) {
        await club.deleteOne();
        return res.status(404).json({ message: "Secretary user not found" });
      }
      if (!["student", "club_secretary"].includes(secretary.role)) {
        await club.deleteOne();
        return res.status(400).json({ message: "Secretary must be a student" });
      }

      club.secretary = secretary._id;
      if (!club.members.some((id) => id.toString() === secretary._id.toString())) {
        club.members.push(secretary._id);
      }
      await club.save();

      secretary.role = "club_secretary";
      if (!Array.isArray(secretary.clubIds)) secretary.clubIds = [];
      if (!secretary.clubIds.some((id) => id.toString() === club._id.toString())) {
        secretary.clubIds.push(club._id);
      }
      if (!secretary.clubId) secretary.clubId = club._id;
      await secretary.save();
    }

    res.status(201).json(club);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.transferSecretary = async (req, res) => {
  try {
    const { newSecretaryEmail, newSecretaryId } = req.body;
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ message: "Club not found" });

    if (req.user.role === "club_secretary" && club.secretary?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the current club secretary can transfer this role" });
    }

    const query = newSecretaryId ? { _id: newSecretaryId } : newSecretaryEmail ? { email: newSecretaryEmail.toLowerCase() } : null;
    if (!query) return res.status(400).json({ message: "Provide newSecretaryEmail or newSecretaryId" });

    const newSecretary = await User.findOne(query);
    if (!newSecretary) return res.status(404).json({ message: "New secretary not found" });
    if (!["student", "club_secretary"].includes(newSecretary.role)) {
      return res.status(400).json({ message: "New secretary must be a student" });
    }

    const currentSecretary = club.secretary ? await User.findById(club.secretary) : null;

    club.secretary = newSecretary._id;
    if (!club.members.some((id) => id.toString() === newSecretary._id.toString())) {
      club.members.push(newSecretary._id);
    }
    await club.save();

    newSecretary.role = "club_secretary";
    if (!Array.isArray(newSecretary.clubIds)) newSecretary.clubIds = [];
    if (!newSecretary.clubIds.some((id) => id.toString() === club._id.toString())) {
      newSecretary.clubIds.push(club._id);
    }
    if (!newSecretary.clubId) newSecretary.clubId = club._id;
    await newSecretary.save();

    if (currentSecretary && currentSecretary._id.toString() !== newSecretary._id.toString()) {
      const remaining = await Club.countDocuments({ secretary: currentSecretary._id, _id: { $ne: club._id } });
      if (remaining === 0) {
        currentSecretary.role = "student";
      }
      await currentSecretary.save();
    }

    res.json({ message: "Secretary role transferred successfully", club });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.addClubMember = async (req, res) => {
  try {
    const { memberEmail, memberId } = req.body;
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ message: "Club not found" });

    if (req.user.role !== "admin" && club.secretary?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the club secretary or admin can add members" });
    }

    const query = memberId ? { _id: memberId } : memberEmail ? { email: memberEmail.toLowerCase() } : null;
    if (!query) return res.status(400).json({ message: "Provide memberEmail or memberId" });

    const member = await User.findOne(query);
    if (!member) return res.status(404).json({ message: "Member user not found" });
    if (!["student", "club_secretary"].includes(member.role)) {
      return res.status(400).json({ message: "Only students can be club members" });
    }
    if (club.members.some((id) => id.toString() === member._id.toString())) {
      return res.status(400).json({ message: "User is already a member of this club" });
    }

    club.members.push(member._id);
    await club.save();

    if (!Array.isArray(member.clubIds)) member.clubIds = [];
    if (!member.clubIds.some((id) => id.toString() === club._id.toString())) {
      member.clubIds.push(club._id);
    }
    if (!member.clubId) member.clubId = club._id;
    await member.save();

    res.status(201).json({ message: "Member added to club", club });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getClubMembers = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id)
      .populate("secretary", "name email role")
      .populate("members", "name email role");
    if (!club) return res.status(404).json({ message: "Club not found" });
    res.json(club);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getClubDashboard = async (req, res) => {
  try {
    const clubId = req.params.id;
    const now = new Date();
    const [totalEvents, upcomingEvents, recentEvents] = await Promise.all([
      Event.countDocuments({ clubId }),
      Event.countDocuments({ clubId, date: { $gte: now }, status: "approved" }),
      Event.find({ clubId }).sort({ date: -1 }).limit(5).populate("venue", "name"),
    ]);
    const eventIds = recentEvents.map((e) => e._id);
    const totalRegistrations = await Registration.countDocuments({ eventId: { $in: eventIds } });
    res.json({ totalEvents, upcomingEvents, totalRegistrations, recentEvents });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
