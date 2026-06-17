const router = require("express").Router();
const { getClubs, createClub, getClubDashboard, transferSecretary, addClubMember, getClubMembers } = require("../controllers/clubController");
const { protect, authorize } = require("../middleware/auth");

router.get("/", getClubs);
router.post("/", protect, authorize("admin", "faculty_coordinator"), createClub);
router.post("/:id/members", protect, addClubMember);
router.get("/:id/members", protect, getClubMembers);
router.post("/:id/transfer-secretary", protect, authorize("club_secretary", "admin"), transferSecretary);
router.get("/:id/dashboard", protect, authorize("club_secretary", "admin"), getClubDashboard);

module.exports = router;
