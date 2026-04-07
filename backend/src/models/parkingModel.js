const mongoose = require('mongoose');

const parkingSchema = new mongoose.Schema({
    zone: { type: String, required: true }, // e.g., 'Zone A'
    totalSlots: { type: Number, required: true },
    availableSlots: { type: Number, required: true },
    status: { type: String, enum: ['Open', 'Full', 'Maintenance'], default: 'Open' },
    lastUpdated: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Parking', parkingSchema);
