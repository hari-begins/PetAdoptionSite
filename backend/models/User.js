const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    firstName: {
        type: String
    },
    lastName: {
        type: String
    },
    phone: {
        type: String
    },
    profilePhoto: {
        type: String,
        default: '/images/default-profile.jpg'
    },
    favorites: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Pet'
    }],
    notificationPreferences: {
        newPetNotifications: {
            type: Boolean,
            default: true
        },
        adoptionNotifications: {
            type: Boolean,
            default: true
        },
        emailNotifications: {
            type: Boolean,
            default: true
        }
    },
    privacy: {
        profileVisible: {
            type: Boolean,
            default: true
        },
        activityVisible: {
            type: Boolean,
            default: true
        }
    },
    communication: {
        newsletter: {
            type: Boolean,
            default: true
        },
        promotional: {
            type: Boolean,
            default: false
        }
    },
    accountStatus: {
        type: String,
        enum: ['active', 'deactivated', 'deleted'],
        default: 'active'
    },
    isAdmin: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.models.User || mongoose.model('User', UserSchema);
