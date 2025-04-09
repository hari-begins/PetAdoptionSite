const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const path = require('path');
const User = require('../models/User');
const Pet = require('../models/Pet');
const Adoption = require('../models/Adoption');
const Donation = require('../models/Donation');
const Notification = require('../models/Notification');

// Admin authentication middleware
const adminAuthMiddleware = async (req, res, next) => {
  if (!req.session) {
    console.log('No session found');
    return res.status(401).json({ error: 'Not authorized as admin' });
  }
  
  console.log('Session check:', {
    sessionExists: !!req.session,
    userExists: !!req.session.user,
    isAdmin: req.session.user?.isAdmin
  });
  
  if (req.session.user && req.session.user.isAdmin) {
    console.log('Admin authenticated:', req.session.user.email);
    next();
  } else {
    console.log('Admin authentication failed - Not an admin user');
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

// Serve the donations.html page
router.get('/donations-page', adminAuthMiddleware, (req, res) => {
  res.sendFile(path.join(__dirname, '../public/admin', 'donation.html'));
});
  
// Get dashboard data
router.get('/dashboard', adminAuthMiddleware, async (req, res) => {
  try {
    console.log('Fetching dashboard data');
    const pets = await Pet.countDocuments();
    const users = await User.countDocuments({ isAdmin: { $ne: true } });
    const adoptions = await Adoption.countDocuments();
    const pending = await Adoption.countDocuments({ status: 'pending' });
    
    // Get pet categories count for chart
    const petCategories = await Pet.aggregate([
      { $group: { _id: "$type", count: { $sum: 1 } } }
    ]);
    
    // Get recent adoptions
    const recentAdoptions = await Adoption.find()
      .populate('petId', 'name image imageUrl')
      .populate('userId', 'name')
      .sort({ applicationDate: -1 })
      .limit(5);

    // Get recent donations
    const recentDonations = await Donation.find()
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .limit(3);
    
    // Get recent users (non-admin)
    const recentUsers = await User.find({ isAdmin: { $ne: true } })
      .sort({ createdAt: -1 })
      .limit(2)
      .select('name email createdAt');
    
    console.log('Dashboard stats:', { pets, users, adoptions, pending });
    
    res.json({
      stats: {
        pets,
        users,
        adoptions,
        pending,
        petCategories: petCategories.map(cat => ({
          label: cat._id || 'Other',
          count: cat.count
        }))
      },
      recentAdoptions: recentAdoptions.map(adoption => ({
        _id: adoption._id,
        pet: {
          name: adoption.petId.name,
          imageUrl: adoption.petId.imageUrl || adoption.petId.image || 'images/paws.png'
        },
        user: {
          name: adoption.userId.name
        },
        status: adoption.status,
        createdAt: adoption.applicationDate
      })),
      recentDonations: recentDonations.map(donation => ({
        _id: donation._id,
        petName: donation.petName,
        petImage: donation.petImage || 'images/paws.png',
        donorName: donation.user ? donation.user.name : donation.donorName || 'Anonymous',
        status: donation.status,
        createdAt: donation.createdAt
      })),
      recentUsers: recentUsers.map(user => ({
        name: user.name,
        email: user.email,
        createdAt: user.createdAt
      }))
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

    // Send notifications to users who have enabled new pet notifications
    try {
      const users = await User.find({
        'notificationPreferences.newPetNotifications': true,
        'accountStatus': 'active' // Only send to active users
      });

      const petDetails = `${age ? age + ' year old ' : ''}${breed ? breed + ' ' : ''}${type}`;
      const notifications = users.map(user => ({
        userId: user._id,
        title: 'New Pet Available for Adoption',
        message: `${name}, a ${petDetails}, has just been added to our adoption list! View their profile to learn more.`,
        type: 'new_pet',
        relatedId: newPet._id
      }));

      if (notifications.length > 0) {
        await Notification.insertMany(notifications);
        console.log(`Sent new pet notifications to ${notifications.length} users`);
      }
    } catch (notificationError) {
      console.error('Error sending notifications:', notificationError);
      // Continue with the response even if notifications fail
    }
    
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

// Update pet status
router.put('/pets/:id/status', adminAuthMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const pet = await Pet.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!pet) {
      return res.status(404).json({ error: 'Pet not found' });
    }

    res.json(pet);
  } catch (error) {
    console.error('Error updating pet status:', error);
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

// Get a specific user
router.get('/users/:id', adminAuthMiddleware, async (req, res) => {
  try {
    console.log('Fetching user with ID:', req.params.id);
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      console.log('User not found with ID:', req.params.id);
      return res.status(404).json({ error: 'User not found' });
    }
    
    console.log('User found:', user.name);
    res.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update a user
router.put('/users/:id', adminAuthMiddleware, async (req, res) => {
  try {
    const { name, email } = req.body;
    console.log('Updating user with ID:', req.params.id);
    
    // Check if email is already taken by another user
    const existingUser = await User.findOne({ email, _id: { $ne: req.params.id } });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }
    
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email },
      { new: true, runValidators: true }
    ).select('-password');
    
    if (!user) {
      console.log('User not found for update with ID:', req.params.id);
      return res.status(404).json({ error: 'User not found' });
    }
    
    console.log('User updated:', user.name);
    res.json(user);
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete a user
router.delete('/users/:id', adminAuthMiddleware, async (req, res) => {
  try {
    console.log('Deleting user with ID:', req.params.id);
    const user = await User.findByIdAndDelete(req.params.id);
    
    if (!user) {
      console.log('User not found for deletion with ID:', req.params.id);
      return res.status(404).json({ error: 'User not found' });
    }
    
    console.log('User deleted:', user.name);
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all adoption requests
router.get('/adoptions', adminAuthMiddleware, async (req, res) => {
  try {
    console.log('Fetching all adoption requests');
    console.log('Session user:', req.session.user);
    
    const adoptions = await Adoption.find()
      .populate('petId', 'name species breed age image')
      .populate('userId', 'name email phone address');
      
    console.log(`Found ${adoptions.length} adoption requests:`, 
      adoptions.map(a => ({
        id: a._id,
        pet: a.petId?.name,
        applicant: `${a.applicantInfo.firstName} ${a.applicantInfo.lastName}`,
        status: a.status
      }))
    );
    
    res.json(adoptions);
  } catch (error) {
    console.error('Error fetching adoptions:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get a specific adoption request
router.get('/adoptions/:id', adminAuthMiddleware, async (req, res) => {
  try {
    console.log('Fetching adoption request with ID:', req.params.id);
    const adoption = await Adoption.findById(req.params.id)
      .populate('petId', 'name species breed age image')
      .populate('userId', 'name email phone address');

    if (!adoption) {
      console.log('Adoption request not found with ID:', req.params.id);
      return res.status(404).json({ error: 'Adoption request not found' });
    }

    console.log('Adoption request found:', adoption._id);
    res.json(adoption);
  } catch (error) {
    console.error('Error fetching adoption request:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update adoption status
router.put('/adoptions/:id/status', adminAuthMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    console.log(`Updating adoption status to ${status} for ID: ${req.params.id}`);
    
    const adoption = await Adoption.findById(req.params.id)
      .populate('petId', 'name species breed age image');
    
    if (!adoption) {
      console.log('Adoption request not found with ID:', req.params.id);
      return res.status(404).json({ error: 'Adoption request not found' });
    }

    // Update pet status based on adoption status
    if (adoption.petId) {
      const petStatus = status === 'approved' ? 'adopted' : 'available';
      await Pet.findByIdAndUpdate(adoption.petId._id, { status: petStatus });
    }

    // Update adoption status
    adoption.status = status;
    await adoption.save();

    // Create notification for the user with proper pet name
    const notification = new Notification({
      userId: adoption.userId,
      title: `Adoption ${status}`,
      message: `Your adoption request for ${adoption.petId ? adoption.petId.name : 'the pet'} has been ${status}.`,
      type: 'adoption',
      relatedId: adoption._id
    });
    await notification.save();
    
    // Fetch updated adoption with populated fields
    const updatedAdoption = await Adoption.findById(adoption._id)
      .populate('petId', 'name species breed age image')
      .populate('userId', 'name email phone address');
    
    console.log('Adoption status updated for:', adoption._id);
    res.json(updatedAdoption);
  } catch (error) {
    console.error('Error updating adoption status:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete an adoption request
router.delete('/adoptions/:id', adminAuthMiddleware, async (req, res) => {
  try {
    console.log('Attempting to delete adoption with ID:', req.params.id);
    
    const adoption = await Adoption.findById(req.params.id);
    if (!adoption) {
      console.log('Adoption not found for deletion with ID:', req.params.id);
      return res.status(404).json({ error: 'Adoption not found' });
    }

    console.log('Found adoption to delete:', {
      id: adoption._id,
      petId: adoption.petId,
      status: adoption.status
    });

    // Reset the pet's status to available
    if (adoption.petId) {
      console.log('Updating pet status to available:', adoption.petId);
      await Pet.findByIdAndUpdate(adoption.petId, { status: 'available' });
    }

    // Delete the adoption
    console.log('Deleting adoption record');
    await Adoption.findByIdAndDelete(adoption._id);

    console.log('Adoption deleted successfully');
    res.json({ success: true, message: 'Adoption deleted successfully' });
  } catch (error) {
    console.error('Error deleting adoption:', error);
    res.status(500).json({ error: 'Server error: ' + error.message });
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

// Delete a pet donation
router.delete('/donations/:id', adminAuthMiddleware, async (req, res) => {
  try {
    console.log('Deleting donation with ID:', req.params.id);
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({ error: 'Donation not found' });
    }

    // Delete the donation
    await Donation.findByIdAndDelete(req.params.id);

    console.log('Donation deleted successfully');
    res.json({ success: true, message: 'Donation deleted successfully' });
  } catch (error) {
    console.error('Error deleting donation:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all pet donations
router.get('/pet-donations', adminAuthMiddleware, async (req, res) => {
  try {
    console.log('Fetching all pet donations');
    const donations = await Donation.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 });
      
    console.log(`Found ${donations.length} pet donations`);
    res.json(donations);
  } catch (error) {
    console.error('Error fetching pet donations:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get a specific pet donation
router.get('/pet-donations/:id', adminAuthMiddleware, async (req, res) => {
  try {
    console.log('Fetching pet donation with ID:', req.params.id);
    const donation = await Donation.findById(req.params.id)
      .populate('user', 'name email');

    if (!donation) {
      console.log('Pet donation not found with ID:', req.params.id);
      return res.status(404).json({ error: 'Pet donation not found' });
    }

    console.log('Pet donation found:', donation.petName);
    res.json(donation);
  } catch (error) {
    console.error('Error fetching pet donation:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update pet donation status and create pet if approved
router.put('/pet-donations/:id/status', adminAuthMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    console.log(`Updating pet donation status to ${status} for ID: ${req.params.id}`);
    
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ error: 'Donation not found' });
    }

    // Create notification for the user
    const notification = new Notification({
      userId: donation.user,
      title: `Pet Donation ${status}`,
      message: `Your pet donation for ${donation.petName} has been ${status}.`,
      type: 'donation',
      relatedId: donation._id
    });
    await notification.save();

    // If approving the donation, create a new pet
    if (status === 'approved') {
      const newPet = new Pet({
        name: donation.petName,
        age: donation.age,
        breed: donation.breed,
        type: donation.type,
        imageUrl: donation.imageUrl
      });
      await newPet.save();
    }

    // Update donation status
    donation.status = status;
    await donation.save();

    res.json({ success: true, donation });
  } catch (error) {
    console.error('Error updating pet donation status:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;