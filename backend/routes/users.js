const router = require("express").Router();
const { getProfile, toggleBookmark, getBookmarks, getAllUsers, updateUserRole } = require("../controllers/userController");
const { protect, authorize } = require("../middleware/auth");

router.get("/profile", protect, getProfile);
router.get("/bookmarks", protect, getBookmarks);
router.patch("/bookmark/:eventId", protect, toggleBookmark);
router.get("/", protect, authorize("admin", "faculty_coordinator"), getAllUsers);
router.patch("/role", protect, authorize("faculty_coordinator", "admin"), updateUserRole);
router.patch("/:id/role", protect, authorize("faculty_coordinator", "admin"), updateUserRole);

module.exports = router;
