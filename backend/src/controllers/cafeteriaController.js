const Order = require('../models/orderModel');

// @desc    Get all orders for cafeteria
// @route   GET /api/v1/cafeteria/orders
// @access  PrivateStaff
const getOrders = async (req, res) => {
    try {
        const orders = await Order.find({}).sort({ createdAt: -1 });
        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching orders' });
    }
};

// @desc    Update order status
// @route   PATCH /api/v1/cafeteria/orders/:id
// @access  PrivateStaff
const updateOrderStatus = async (req, res) => {
    const { status } = req.body;
    try {
        const order = await Order.findById(req.params.id);
        if (order) {
            order.status = status;
            const updatedOrder = await order.save();
            res.json(updatedOrder);
        } else {
            res.status(404).json({ message: 'Order not found' });
        }
    } catch (error) {
        res.status(400).json({ message: 'Invalid order data' });
    }
};

// @desc    Place a new order (Student)
// @route   POST /api/v1/cafeteria/orders
// @access  Private
const placeOrder = async (req, res) => {
    const { items, totalAmount, type } = req.body;
    const orderNumber = Math.floor(1000 + Math.random() * 9000).toString();
    try {
        const order = await Order.create({ userId: req.user._id, items, totalAmount, type, orderNumber });
        res.status(201).json(order);
    } catch (error) {
        res.status(400).json({ message: 'Error placing order' });
    }
};

module.exports = { getOrders, updateOrderStatus, placeOrder };
