const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const path = require('path'); // Add path module
const User = require('../models/User');
const Pet = require('../models/Pet'); // Assuming this is your Pet model
const Adoption = require('../models/Adoption'); // You'll need to create this model
const Donation = require('../models/Donation'); // You'll need to create this model

// Admin authentication middleware
const adminAuthMiddleware = async (req, res, next) => {
  if (req.session && req.session.user && req.session.user.isAdmin) {
    next();
  } else {
    res.status(401).json({ error: 'Not authorized as admin' });
  }
};

// Admin login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user || !user.isAdmin) {
      return res.status(400).json({ success: false, message: 'Invalid credentials or not an admin' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid credentials' });
    }

    req.session.user = { 
      id: user._id, 
      name: user.name, 
      email: user.email,
      isAdmin: user.isAdmin 
    };
    
    res.json({ 
      success: true, 
      message: 'Admin login successful'
    });

  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Admin logout
router.get('/logout', adminAuthMiddleware, (req, res) => {
    try {
      // Destroy the session
      req.session.destroy((err) => {
        if (err) {
          console.error('Error destroying session:', err);
          return res.status(500).json({ success: false, message: 'Logout failed' });
        }
        
        // If using cookies, you might also want to clear the cookie
        res.clearCookie('session-id'); // Use your actual cookie name here
        
        // Redirect to the index page instead of returning JSON
        res.redirect('/index.html');
      });
    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  });

// Serve the pets.html page
router.get('/pets-page', adminAuthMiddleware, (req, res) => {
  res.sendFile(path.join(__dirname, '../public/admin', 'pets.html'));
});
  
// Get dashboard data
router.get('/dashboard', adminAuthMiddleware, async (req, res) => {
  try {
    const pets = await Pet.countDocuments();
    const users = await User.countDocuments({ isAdmin: { $ne: true } });
    const adoptions = await Adoption.countDocuments();
    const donations = await Donation.countDocuments();
    
    res.json({
      stats: {
        pets,
        users,
        adoptions,
        donations
      }
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all pets with pagination
router.get('/pets', adminAuthMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    const pets = await Pet.find().skip(skip).limit(limit);
    const total = await Pet.countDocuments();
    
    // Set proper content type header
    res.setHeader('Content-Type', 'application/json');
    
    res.json({
      pets,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching pets:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Add a new pet
router.post('/pets', adminAuthMiddleware, async (req, res) => {
  try {
    const { name, age, breed, type, imageUrl } = req.body;
    const newPet = new Pet({ name, age, breed, type, imageUrl });
    await newPet.save();
    res.status(201).json({ success: true, pet: newPet });
  } catch (error) {
    console.error('Error adding pet:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update a pet
router.put('/pets/:id', adminAuthMiddleware, async (req, res) => {
  try {
    const { name, age, breed, type, imageUrl } = req.body;
    const pet = await Pet.findByIdAndUpdate(
      req.params.id, 
      { name, age, breed, type, imageUrl },
      { new: true, runValidators: true }
    );
    
    if (!pet) {
      return res.status(404).json({ error: 'Pet not found' });
    }
    
    res.json({ success: true, pet });
  } catch (error) {
    console.error('Error updating pet:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete a pet
router.delete('/pets/:id', adminAuthMiddleware, async (req, res) => {
  try {
    const pet = await Pet.findByIdAndDelete(req.params.id);
    
    if (!pet) {
      return res.status(404).json({ error: 'Pet not found' });
    }
    
    res.json({ success: true, message: 'Pet deleted successfully' });
  } catch (error) {
    console.error('Error deleting pet:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all users (non-admin)
router.get('/users', adminAuthMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    const users = await User.find({ isAdmin: { $ne: true } })
      .select('-password')
      .skip(skip)
      .limit(limit);
      
    const total = await User.countDocuments({ isAdmin: { $ne: true } });
    
    res.json({
      users,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all adoption requests
router.get('/adoptions', adminAuthMiddleware, async (req, res) => {
  try {
    const adoptions = await Adoption.find()
      .populate('user', 'name email')
      .populate('pet', 'name type breed');
      
    res.json(adoptions);
  } catch (error) {
    console.error('Error fetching adoptions:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update adoption status
router.put('/adoptions/:id', adminAuthMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const adoption = await Adoption.findByIdAndUpdate(
      req.params.id,
      { status, updatedAt: Date.now() },
      { new: true }
    ).populate('user', 'name email').populate('pet', 'name type breed');
    
    if (!adoption) {
      return res.status(404).json({ error: 'Adoption request not found' });
    }
    
    // Here you could add notification logic to inform the user
    
    res.json({ success: true, adoption });
  } catch (error) {
    console.error('Error updating adoption status:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all donations
router.get('/donations', adminAuthMiddleware, async (req, res) => {
  try {
    const donations = await Donation.find()
      .populate('user', 'name email');
      
    res.json(donations);
  } catch (error) {
    console.error('Error fetching donations:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;