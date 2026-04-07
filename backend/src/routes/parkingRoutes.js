const express = require('express');
const router = express.Router();
const { protect, staffOnly } = require('../middleware/adminMiddleware');
const { getParkingZones, updateParkingSlots } = require('../controllers/parkingController');

router.get('/zones', getParkingZones);
router.patch('/zones/:id', protect, staffOnly, updateParkingSlots);

module.exports = router;
