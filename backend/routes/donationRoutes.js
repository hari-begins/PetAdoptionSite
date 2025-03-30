const express = require('express');
const router = express.Router();
const Donation = require('../models/Donation');

// Submit a new pet donation
router.post('/', async (req, res) => {
    try {
        // Get user ID from auth middleware
        const userId = req.user.id;
        
        // Get donation details from request body
        const { petName, age, breed, type, imageUrl } = req.body;
        
        console.log('Received donation data:', { petName, age, breed, type, imageUrl });
        
        if (!petName || !age || !breed || !type || !imageUrl) {
            return res.status(400).json({ 
                success: false,
                error: 'Please provide all required fields',
                missing: Object.entries({ petName, age, breed, type, imageUrl })
                    .filter(([_, value]) => !value)
                    .map(([key]) => key)
            });
        }

        const newDonation = new Donation({
            user: userId,
            petName,
            age: Number(age),
            breed,
            type,
            imageUrl,
            amount: 0,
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
        if (error.name === 'ValidationError') {
            return res.status(400).json({ 
                success: false,
                error: 'Validation error: ' + error.message 
            });
        }
        if (error.name === 'CastError') {
            return res.status(400).json({ 
                success: false,
                error: 'Invalid data format: ' + error.message 
            });
        }
        res.status(500).json({ 
            success: false,
            error: 'Server error while processing donation'
        });
    }
});

// Get all donations for current user
router.get('/user', async (req, res) => {
    try {
        const userId = req.user.id;
        console.log('Fetching donations for user:', userId);
        
        const donations = await Donation.find({ user: userId })
            .sort({ createdAt: -1 });
            
        console.log(`Found ${donations.length} donations for user`);
        res.json({
            success: true,
            donations
        });
    } catch (error) {
        console.error('Error fetching user donations:', error);
        res.status(500).json({ 
            success: false,
            error: 'Error fetching donations'
        });
    }
});

// Get a specific donation
router.get('/:id', async (req, res) => {
    try {
        const donation = await Donation.findById(req.params.id);
        if (!donation) {
            return res.status(404).json({
                success: false,
                error: 'Donation not found'
            });
        }
        
        // Check if the user owns this donation
        if (donation.user.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                error: 'Not authorized to view this donation'
            });
        }
        
        res.json({
            success: true,
            donation
        });
    } catch (error) {
        console.error('Error fetching donation:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({
                success: false,
                error: 'Invalid donation ID'
            });
        }
        res.status(500).json({
            success: false,
            error: 'Error fetching donation'
        });
    }
});

module.exports = router;