const express = require('express');
const router = express.Router();
const { 
    getAllBookings, 
    updateBookingStatus, 
    deleteBooking,
    getAllRooms,
    createRoom,
    deleteRoomAsset
} = require('../controllers/studyRoomController');

router.get('/', getAllBookings);
router.patch('/:id', updateBookingStatus);
router.delete('/:id', deleteBooking);

// Asset Management
router.get('/rooms', getAllRooms);
router.post('/rooms', createRoom);
router.delete('/rooms/:id', deleteRoomAsset);

module.exports = router;
