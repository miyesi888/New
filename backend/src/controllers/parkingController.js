const Parking = require('../models/parkingModel');

// @desc    Get all parking zones
// @route   GET /api/v1/parking/zones
// @access  Public
const getParkingZones = async (req, res) => {
    try {
        const zones = await Parking.find({});
        res.json(zones);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching parking data' });
    }
};

// @desc    Update parking zone slots (Security/Admin)
// @route   PATCH /api/v1/parking/zones/:id
// @access  PrivateAdmin/Security
const updateParkingSlots = async (req, res) => {
    const { availableSlots, totalSlots, status } = req.body;
    try {
        const zone = await Parking.findById(req.params.id);
        if (zone) {
            if (availableSlots !== undefined) zone.availableSlots = availableSlots;
            if (totalSlots !== undefined) zone.totalSlots = totalSlots;
            if (status !== undefined) zone.status = status;
            zone.lastUpdated = Date.now();
            const updatedZone = await zone.save();
            res.json(updatedZone);
        } else {
            res.status(404).json({ message: 'Parking zone not found' });
        }
    } catch (error) {
        res.status(400).json({ message: 'Invalid parking data' });
    }
};

module.exports = { getParkingZones, updateParkingSlots };
