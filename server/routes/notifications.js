const express = require("express");
const { readData, writeData } = require("../utils/database");
const requireLogin = require("../middleware/requireLogin");
const { runReminderChecks } = require("../utils/reminderScheduler");

const router = express.Router();

// A notification the user can still see: it is theirs and has not been deleted (US-29).
// Deleting only sets "dismissed", so the dedupe key survives and the same
// deadline / follow-up reminder is not created again on the next check.
const isVisibleTo = (item, userId) => item.userId === userId && !item.dismissed;

// GET /api/notifications -> the logged-in user's notifications (newest first) and how many are unread
router.get("/", requireLogin, (req, res) => {
    try {
        // Create any reminders that became due since the last scheduled check.
        // A failing check is logged and does not stop the bell from loading (US#08-SP4 AT7).
        runReminderChecks();

        const notifications = readData("notifications")
            .filter((item) => isVisibleTo(item, req.session.userId))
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
            if (isVisibleTo(item, req.session.userId)) {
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

// Mark one notification, checking ownership before changing anything.
router.patch("/:id/read", requireLogin, (req, res) => {
    try {
        const notifications = readData("notifications");
        const notification = notifications.find(item =>
            item.id === req.params.id && isVisibleTo(item, req.session.userId)
        );
        // Do not reveal whether another user's notification exists.
        if (!notification) {
            return res.status(404).json({ message: "Notification not found." });
        }
        // Repeated clicks succeed without writing the same change again.
        if (!notification.read) {
            notification.read = true;
            writeData("notifications", notifications);
        }
        const unreadCount = notifications.filter(item =>
            isVisibleTo(item, req.session.userId) && !item.read
        ).length;
        return res.json({ notification, unreadCount });
    } catch (error) {
        console.error("Could not mark notification as read:", error.message);
        return res.status(500).json({ message: "Could not update your notification." });
    }
});

// DELETE /api/notifications/read -> "Clear read": delete all of the user's read notifications (US-29).
// This route is declared before "/:id" so that "read" is not treated as an id.
router.delete("/read", requireLogin, (req, res) => {
    try {
        const notifications = readData("notifications");
        const removedIds = [];
        notifications.forEach((item) => {
            if (isVisibleTo(item, req.session.userId) && item.read) {
                item.dismissed = true;
                removedIds.push(item.id);
            }
        });
        if (removedIds.length > 0) {
            writeData("notifications", notifications);
        }
        // Only read notifications were removed, so the unread count is unchanged.
        const unreadCount = notifications.filter(item =>
            isVisibleTo(item, req.session.userId) && !item.read
        ).length;
        return res.json({ removedIds, unreadCount });
    } catch (error) {
        console.error("Could not clear read notifications:", error.message);
        return res.status(500).json({ message: "Could not clear your read notifications." });
    }
});

// DELETE /api/notifications/:id -> delete one of the user's own notifications (US-29).
router.delete("/:id", requireLogin, (req, res) => {
    try {
        const notifications = readData("notifications");
        const notification = notifications.find(item =>
            item.id === req.params.id && isVisibleTo(item, req.session.userId)
        );
        // Same answer for "does not exist" and "belongs to someone else".
        if (!notification) {
            return res.status(404).json({ message: "Notification not found." });
        }
        notification.dismissed = true;
        writeData("notifications", notifications);
        const unreadCount = notifications.filter(item =>
            isVisibleTo(item, req.session.userId) && !item.read
        ).length;
        return res.json({ removedId: notification.id, unreadCount });
    } catch (error) {
        console.error("Could not delete notification:", error.message);
        return res.status(500).json({ message: "Could not delete your notification." });
    }
});

module.exports = router;
