  const express = require('express');
  const router = express.Router();
  const bcrypt = require('bcrypt');
  const path = require('path');
  const User = require('../models/User');
  const Pet = require('../models/Pet');
  const Adoption = require('../models/Adoption');
  const Donation = require('../models/Donation');

  // Admin authentication middleware
  const adminAuthMiddleware = async (req, res, next) => {
    // Add more debugging for session
    console.log('Session check:', req.session);
    
    if (req.session && req.session.user && req.session.user.isAdmin) {
      console.log('Admin authenticated:', req.session.user.email);
      next();
    } else {
      console.log('Admin authentication failed');
      res.status(401).json({ error: 'Not authorized as admin' });
    }
  };

  // Admin login
  router.post('/login', async (req, res) => {
    const { email, password } = req.body;
    console.log('Admin login attempt for:', email);

    try {
      const user = await User.findOne({ email });
      if (!user || !user.isAdmin) {
        console.log('Invalid credentials or not an admin');
        return res.status(400).json({ success: false, message: 'Invalid credentials or not an admin' });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        console.log('Password incorrect for admin:', email);
        return res.status(400).json({ success: false, message: 'Invalid credentials' });
      }

      // Creating session with admin privileges
      req.session.user = { 
        id: user._id, 
        name: user.name, 
        email: user.email,
        isAdmin: user.isAdmin 
      };
      
      console.log('Admin login successful:', email);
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
  router.get('/logout', (req, res) => {
    // Removed adminAuthMiddleware to prevent logout issues
    try {
      console.log('Admin logout attempt');
      // Destroy the session
      req.session.destroy((err) => {
        if (err) {
          console.error('Error destroying session:', err);
          return res.status(500).json({ success: false, message: 'Logout failed' });
        }
        
        // Clear the cookie
        res.clearCookie('connect.sid'); // Use actual cookie name (usually connect.sid)
        
        console.log('Admin logout successful');
        // Redirect to the index page
        res.redirect('../index.html');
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
      console.log('Fetching dashboard data');
      const pets = await Pet.countDocuments();
      const users = await User.countDocuments({ isAdmin: { $ne: true } });
      const adoptions = await Adoption.countDocuments();
      const donations = await Donation.countDocuments();
      
      console.log('Dashboard stats:', { pets, users, adoptions, donations });
      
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
      
      console.log(`Fetching pets - page: ${page}, limit: ${limit}`);
      
      const pets = await Pet.find().skip(skip).limit(limit);
      const total = await Pet.countDocuments();
      
      console.log(`Found ${pets.length} pets (total: ${total})`);
      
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

  // Get a specific pet
  router.get('/pets/:id', adminAuthMiddleware, async (req, res) => {
    try {
      console.log('Fetching pet with ID:', req.params.id);
      const pet = await Pet.findById(req.params.id);
      
      if (!pet) {
        console.log('Pet not found with ID:', req.params.id);
        return res.status(404).json({ error: 'Pet not found' });
      }
      
      console.log('Pet found:', pet.name);
      res.json({ success: true, pet });
    } catch (error) {
      console.error('Error fetching pet:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Add a new pet
  router.post('/pets', adminAuthMiddleware, async (req, res) => {
    try {
      const { name, age, breed, type, imageUrl, description } = req.body;
      console.log('Adding new pet:', { name, type, breed });
      
      // Validate required fields
      if (!name || !type) {
        return res.status(400).json({ error: 'Name and type are required' });
      }
      
      const newPet = new Pet({ 
        name, 
        age, 
        breed, 
        type, 
        imageUrl, 
        description 
      });
      
      await newPet.save();
      console.log('New pet added with ID:', newPet._id);
      
      res.status(201).json({ success: true, pet: newPet });
    } catch (error) {
      console.error('Error adding pet:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Update a pet
  router.put('/pets/:id', adminAuthMiddleware, async (req, res) => {
    try {
      const { name, age, breed, type, imageUrl, description } = req.body;
      console.log('Updating pet with ID:', req.params.id);
      
      // Validate required fields
      if (!name || !type) {
        return res.status(400).json({ error: 'Name and type are required' });
      }
      
      const pet = await Pet.findByIdAndUpdate(
        req.params.id, 
        { name, age, breed, type, imageUrl, description },
        { new: true, runValidators: true }
      );
      
      if (!pet) {
        console.log('Pet not found for update with ID:', req.params.id);
        return res.status(404).json({ error: 'Pet not found' });
      }
      
      console.log('Pet updated:', pet.name);
      res.json({ success: true, pet });
    } catch (error) {
      console.error('Error updating pet:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Delete a pet
  router.delete('/pets/:id', adminAuthMiddleware, async (req, res) => {
    try {
      console.log('Deleting pet with ID:', req.params.id);
      const pet = await Pet.findByIdAndDelete(req.params.id);
      
      if (!pet) {
        console.log('Pet not found for deletion with ID:', req.params.id);
        return res.status(404).json({ error: 'Pet not found' });
      }
      
      console.log('Pet deleted:', pet.name);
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
      
      console.log(`Fetching users - page: ${page}, limit: ${limit}`);
      
      const users = await User.find({ isAdmin: { $ne: true } })
        .select('-password')
        .skip(skip)
        .limit(limit);
        
      const total = await User.countDocuments({ isAdmin: { $ne: true } });
      
      console.log(`Found ${users.length} users (total: ${total})`);
      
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
      console.log('Fetching all adoption requests');
      const adoptions = await Adoption.find()
        .populate('user', 'name email')
        .populate('pet', 'name type breed');
        
      console.log(`Found ${adoptions.length} adoption requests`);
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
      console.log(`Updating adoption status to ${status} for ID: ${req.params.id}`);
      
      const adoption = await Adoption.findByIdAndUpdate(
        req.params.id,
        { status, updatedAt: Date.now() },
        { new: true }
      ).populate('user', 'name email').populate('pet', 'name type breed');
      
      if (!adoption) {
        console.log('Adoption request not found with ID:', req.params.id);
        return res.status(404).json({ error: 'Adoption request not found' });
      }
      
      console.log('Adoption status updated for:', adoption.pet.name);
      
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
      console.log('Fetching all donations');
      const donations = await Donation.find()
        .populate('user', 'name email');
        
      console.log(`Found ${donations.length} donations`);
      res.json(donations);
    } catch (error) {
      console.error('Error fetching donations:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  module.exports = router;