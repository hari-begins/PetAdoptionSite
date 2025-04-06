const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Pet = require('../models/Pet');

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

// Get user's favorite pets
router.get('/favorites/pets', async (req, res) => {
    try {
        // Get user ID from session
        if (!req.session?.user?.id) {
            return res.status(401).json({ error: 'User not authenticated' });
        }

        const user = await User.findById(req.session.user.id).populate('favorites');
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json(user.favorites);
    } catch (error) {
        console.error('Error fetching favorites:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Add a pet to favorites
router.post('/favorites/pets/:petId', async (req, res) => {
    try {
        // Get user ID from session
        if (!req.session?.user?.id) {
            return res.status(401).json({ error: 'User not authenticated' });
        }

        const petId = req.params.petId;
        const userId = req.session.user.id;

        // Check if pet exists
        const pet = await Pet.findById(petId);
        if (!pet) {
            return res.status(404).json({ error: 'Pet not found' });
        }

        // Add pet to user's favorites if not already added
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        if (!user.favorites.includes(petId)) {
            user.favorites.push(petId);
            await user.save();
        }

        res.json({ message: 'Pet added to favorites' });
    } catch (error) {
        console.error('Error adding to favorites:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Remove a pet from favorites
router.delete('/favorites/pets/:petId', async (req, res) => {
    try {
        // Get user ID from session
        if (!req.session?.user?.id) {
            return res.status(401).json({ error: 'User not authenticated' });
        }

        const petId = req.params.petId;
        const userId = req.session.user.id;

        // Remove pet from user's favorites
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        user.favorites = user.favorites.filter(id => id.toString() !== petId);
        await user.save();

        res.json({ message: 'Pet removed from favorites' });
    } catch (error) {
        console.error('Error removing from favorites:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
