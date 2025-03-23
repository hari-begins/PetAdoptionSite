// backend/scripts/createAdmin.js
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const User = require('../models/User');

mongoose.connect('mongodb://localhost:27017/pet_adoption')
  .then(async () => {
    try {
      // Check if admin already exists
      const existingAdmin = await User.findOne({ email: 'admin@gmail.com' });
      if (existingAdmin) {
        console.log('Admin user already exists');
        mongoose.disconnect();
        return;
      }
      
      const hashedPassword = await bcrypt.hash('admin123', 10);
      const adminUser = new User({
        name: 'Admin',
        email: 'admin@gmail.com',
        password: hashedPassword,
        isAdmin: true
      });
      await adminUser.save();
      console.log('Admin user created successfully');
    } catch (error) {
      console.error('Error:', error);
    } finally {
      mongoose.disconnect();
    }
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });