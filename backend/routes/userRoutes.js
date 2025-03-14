// userRoutes.js
const express = require('express');
const router = express.Router();
const User = require('../models/User');

router.get('/user/:id', (req, res) => {
    const userId = req.params.id;

    if (!userId) {
        return res.status(400).json({ error: 'User ID is required' });
    }

    User.findById(userId)
        .then(user => res.json(user))
        .catch(err => res.status(500).json({ error: 'Error fetching user data' }));
});
router.put('/user', (req, res) => {
    if (!req.session || !req.session.userId) {
        return res.status(400).json({ error: 'User not authenticated' });
    }
    const { name, firstName, lastName, phone, email } = req.body;
    User.findByIdAndUpdate(req.session.userId, { name, firstName, lastName, phone, email }, { new: true })
        .then(updatedUser => res.json(updatedUser))
        .catch(err => res.status(500).json({ error: 'Error updating user data' }));
});

module.exports = router;
