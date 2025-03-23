const express = require('express');
const router = express.Router();
const User = require('../models/User');

// Get user by ID - No auth required
router.get('/:id', (req, res) => {
    const userId = req.params.id;
    
    if (!userId) {
        return res.status(400).json({ error: 'User ID is required' });
    }
    
    User.findById(userId)
        .then(user => {
            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }
            res.json(user);
        })
        .catch(err => {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Error fetching user data' });
        });
});

// Update user by ID - Requires auth
router.put('/:id', (req, res) => {
    // Check if user is authenticated using session
    if (!req.session || !req.session.user || !req.session.user.id) {
        return res.status(401).json({ error: 'User not authenticated' });
    }
    
    const userId = req.params.id;
    
    // Ensure user can only update their own profile
    if (req.session.user.id !== userId) {
        return res.status(403).json({ error: 'Not authorized to update this profile' });
    }
    
    const { name, firstName, lastName, phone, email, profilePhoto } = req.body;
    
    User.findByIdAndUpdate(
        userId, 
        { name, firstName, lastName, phone, email, profilePhoto }, 
        { new: true }
    )
    .then(updatedUser => {
        if (!updatedUser) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(updatedUser);
    })
    .catch(err => {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Error updating user data' });
    });
});

// Add user (registration)
router.post('/', (req, res) => {
    const { name, email, password } = req.body;
    
    // Basic validation
    if (!name || !email || !password) {
        return res.status(400).json({ error: 'Please provide all required fields' });
    }
    
    // Check if user already exists
    User.findOne({ email })
        .then(existingUser => {
            if (existingUser) {
                return res.status(400).json({ error: 'User with this email already exists' });
            }
            
            // Create new user
            const newUser = new User({
                name,
                email,
                password // Note: In a real app, you would hash this password
            });
            
            // Save user to database
            return newUser.save();
        })
        .then(user => {
            res.status(201).json(user);
        })
        .catch(err => {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Error creating user' });
        });
});

// Delete user
router.delete('/:id', (req, res) => {
    const userId = req.params.id;
    
    // Check if user is authenticated
    if (!req.user || !req.user.id) {
        return res.status(401).json({ error: 'User not authenticated' });
    }
    
    // Ensure user can only delete their own account (or admin check)
    if (req.user.id !== userId) {
        return res.status(403).json({ error: 'Not authorized to delete this account' });
    }
    
    User.findByIdAndDelete(userId)
        .then(deletedUser => {
            if (!deletedUser) {
                return res.status(404).json({ error: 'User not found' });
            }
            res.json({ message: 'User deleted successfully' });
        })
        .catch(err => {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Error deleting user' });
        });
});

// Get current logged-in user (from session)
router.get('/me', (req, res) => {
    // Check if user is authenticated using session
    if (!req.session || !req.session.user || !req.session.user.id) {
        return res.status(401).json({ error: 'User not authenticated' });
    }
    
    const userId = req.session.user.id;
    
    User.findById(userId)
        .then(user => {
            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }
            // Return user data without sensitive information
            const userData = {
                id: user._id,
                name: user.name,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phone: user.phone,
                profilePhoto: user.profilePhoto
            };
            res.json(userData);
        })
        .catch(err => {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Error fetching user data' });
        });
});

// Update user profile (simplified route for adoption page)
router.put('/update-profile', (req, res) => {
    // Check if user is authenticated using session
    if (!req.session || !req.session.user || !req.session.user.id) {
        return res.status(401).json({ error: 'User not authenticated' });
    }
    
    const userId = req.session.user.id;
    const { firstName, lastName, email, phone } = req.body;
    
    // Update only if values are provided
    const updateData = {};
    if (firstName) updateData.firstName = firstName;
    if (lastName) updateData.lastName = lastName;
    if (email) updateData.email = email;
    if (phone) updateData.phone = phone;
    
    // Only update if there's data to update
    if (Object.keys(updateData).length === 0) {
        return res.json({ message: 'No updates required' });
    }
    
    User.findByIdAndUpdate(
        userId,
        updateData,
        { new: true }
    )
    .then(updatedUser => {
        if (!updatedUser) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json({ 
            message: 'Profile updated successfully',
            user: {
                id: updatedUser._id,
                name: updatedUser.name,
                firstName: updatedUser.firstName,
                lastName: updatedUser.lastName,
                email: updatedUser.email,
                phone: updatedUser.phone
            }
        });
    })
    .catch(err => {
        console.error('Database error:', err);
        res.status(500).json({ error: 'Error updating user data' });
    });
});


module.exports = router;
