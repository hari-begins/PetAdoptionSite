const express = require('express');
const router = express.Router();
const User = require('../models/User'); // Adjust the path as necessary

// POST /api/login
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        // Authenticate user (this should be replaced with actual authentication logic)
        const user = await User.findOne({ email: email });

        if (!user || user.password !== password) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Return the username
        res.json({ username: user.username });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
