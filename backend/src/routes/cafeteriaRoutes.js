const express = require('express');
const router = express.Router();
const { protect, staffOnly } = require('../middleware/adminMiddleware');
const { getOrders, updateOrderStatus, placeOrder } = require('../controllers/cafeteriaController');
const { handlePayHereNotification } = require('../controllers/payhereController');

router.post('/payhere/notify', handlePayHereNotification);

router.use(protect);

router.get('/orders', staffOnly, getOrders);
router.patch('/orders/:id', staffOnly, updateOrderStatus);
router.post('/orders', placeOrder);

module.exports = router;
