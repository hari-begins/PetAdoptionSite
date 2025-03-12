// userRoutes.js
const express = require('express');
const router = express.Router();
const User = require('../models/User');

router.get('/user', (req, res) => {
    if (!req.user || !req.user.id) {
        return res.status(400).json({ error: 'User not authenticated' });
    }
    User.findById(req.user.id)

        .then(user => res.json(user))
        .catch(err => res.status(500).json({ error: 'Error fetching user data' }));
});

router.put('/user', (req, res) => {
    if (!req.user || !req.user.id) {
        return res.status(400).json({ error: 'User not authenticated' });
    }
    const { username, firstName, lastName, phone, email } = req.body;
    User.findByIdAndUpdate(req.user.id, { username, firstName, lastName, phone, email }, { new: true })

        .then(updatedUser => res.json(updatedUser))
        .catch(err => res.status(500).json({ error: 'Error updating user data' }));
});

module.exports = router;
