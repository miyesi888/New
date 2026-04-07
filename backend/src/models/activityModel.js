const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    title: { type: String, required: true },
    subtitle: { type: String, required: true },
    icon: { type: String, required: true }, // Icon name from Lucide
    color: { type: String, required: true }, // Hex color
    type: { type: String, enum: ['post', 'lostfound', 'order', 'parking'], required: true },
    timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Activity', activitySchema);
