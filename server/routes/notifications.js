const express = require("express");
const { readData, writeData } = require("../utils/database");
const requireLogin = require("../middleware/requireLogin");
const { checkDeadlines, checkFollowUps } = require("../utils/notifications");

const router = express.Router();

// GET /api/notifications -> the logged-in user's notifications (newest first) and how many are unread
router.get("/", requireLogin, (req, res) => {
    try {
        // Create any reminders that became due since the last check.
        checkDeadlines();
        checkFollowUps();

        const notifications = readData("notifications")
            .filter((item) => item.userId === req.session.userId)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        const unreadCount = notifications.filter((item) => !item.read).length;

        return res.json({ notifications, unreadCount });
    } catch (error) {
        console.error("Could not load notifications:", error.message);
        return res.status(500).json({ message: "Could not load your notifications." });
    }
});

// PATCH /api/notifications/read-all -> mark all of the user's notifications as read
router.patch("/read-all", requireLogin, (req, res) => {
    try {
        const notifications = readData("notifications");
        notifications.forEach((item) => {
            if (item.userId === req.session.userId) {
                item.read = true;
            }
        });
        writeData("notifications", notifications);

        return res.json({ message: "All notifications marked as read." });
    } catch (error) {
        console.error("Could not update notifications:", error.message);
        return res.status(500).json({ message: "Could not update your notifications." });
    }
});

module.exports = router;
