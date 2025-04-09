const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');

// Get all notifications for a user
router.get('/user', async (req, res) => {
    try {
        let userId = null;
        if (req.session && req.session.user && req.session.user._id) {
            userId = req.session.user._id;
        } else if (req.user && req.user.id) {
            userId = req.user.id;
        }

        if (!userId) {
            return res.status(401).json({ error: "User not authenticated" });
        }

        const notifications = await Notification.find({ userId })
            .sort({ createdAt: -1 });
        res.json(notifications);
    } catch (error) {
        console.error('Error fetching notifications:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Mark notification as read
router.put('/:id/read', async (req, res) => {
    try {
        const notification = await Notification.findByIdAndUpdate(
            req.params.id,
            { status: 'read' },
            { new: true }
        );
        if (!notification) {
            return res.status(404).json({ error: 'Notification not found' });
        }
        res.json(notification);
    } catch (error) {
        console.error('Error updating notification:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Mark all notifications as read for a user
router.put('/user/read-all', async (req, res) => {
    try {
        let userId = null;
        if (req.session && req.session.user && req.session.user._id) {
            userId = req.session.user._id;
        } else if (req.user && req.user.id) {
            userId = req.user.id;
        }

        if (!userId) {
            return res.status(401).json({ error: "User not authenticated" });
        }

        await Notification.updateMany(
            { userId, status: 'unread' },
            { status: 'read' }
        );
        res.json({ message: 'All notifications marked as read' });
    } catch (error) {
        console.error('Error marking notifications as read:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete all read notifications for a user
router.delete('/user/read', async (req, res) => {
    try {
        let userId = null;
        if (req.session && req.session.user && req.session.user._id) {
            userId = req.session.user._id;
        } else if (req.user && req.user.id) {
            userId = req.user.id;
        }

        if (!userId) {
            return res.status(401).json({ error: "User not authenticated" });
        }

        const result = await Notification.deleteMany({ 
            userId, 
            status: 'read' 
        });

        res.json({ 
            success: true, 
            message: 'All read notifications deleted',
            count: result.deletedCount 
        });
    } catch (error) {
        console.error('Error deleting read notifications:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;