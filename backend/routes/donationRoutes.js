const express = require('express');
const router = express.Router();
const Donation = require('../models/Donation');

// Submit a new pet donation
router.post('/', async (req, res) => {
    try {
        // Get user from session (set by authMiddleware)
        const userId = req.user.id;
        const { petName, age, breed, type, imageUrl } = req.body;

        const newDonation = new Donation({
            user: userId,
            petName,
            age,
            breed,
            type,
            imageUrl,
            status: 'pending'
        });
        
        await newDonation.save();
        res.status(201).json({ 
            success: true,
            message: 'Pet donation submitted successfully!',
            donation: newDonation
        });
    } catch (error) {
        console.error('Error submitting pet donation:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get all donations for a user
router.get('/user/:userId', async (req, res) => {
    try {
        const donations = await Donation.find({ user: req.params.userId })
            .sort({ createdAt: -1 });
        res.json(donations);
    } catch (error) {
        console.error('Error fetching user donations:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;