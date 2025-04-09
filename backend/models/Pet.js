const mongoose = require('mongoose');

const PetSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    type: {
        type: String,
        required: true,
        enum: ['dog', 'cat', 'bird', 'fish', 'other']
    },
    breed: String,
    age: Number,
    imageUrl: String,
    description: String,
    status: {
        type: String,
        enum: ['available', 'pending', 'adopted'],
        default: 'available'
    }
});

module.exports = mongoose.model('Pet', PetSchema);
