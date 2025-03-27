const mongoose = require('mongoose');

const DonationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Pet donation details
  petName: {
    type: String,
    required: true
  },
  age: {
    type: Number,
    required: true
  },
  breed: {
    type: String,
    required: true
  },
  type: {
    type: String,
    required: true,
    enum: ['cat', 'dog', 'bird', 'fish', 'other']
  },
  imageUrl: {
    type: String,
    required: true
  },
  // Monetary donation details (optional for pet donations)
  amount: {
    type: Number,
    required: false,
    default: 0
  },
  message: {
    type: String
  },
  paymentId: {
    type: String
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Donation', DonationSchema);