const Order = require('../models/Order');
const Product = require('../models/Product');

// @desc    Create new order
// @route   POST /api/orders
// @access  Sales Rep
const createOrder = async (req, res) => {
    const { salesRepId, items, totalAmount, paymentMethod } = req.body;

    if (items && items.length === 0) {
        return res.status(400).json({ message: 'No order items' });
    }

    try {
        // Validation and Stock Reduction
        for (const item of items) {
            const product = await Product.findById(item.product);
            if (!product) {
                return res.status(404).json({ message: `Product not found: ${item.name}` });
            }
            if (product.quantity < item.quantity) {
                return res.status(400).json({ message: `Insufficient stock for: ${product.name}` });
            }

            // Reduce stock
            product.quantity -= item.quantity;
            await product.save();
        }

        const order = new Order({
            salesRep: salesRepId,
            items,
            totalAmount,
            paymentMethod: paymentMethod || 'Cash'
        });

        const createdOrder = await order.save();
        res.status(201).json(createdOrder);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all orders
// @route   GET /api/orders
// @access  Admin/Sales Rep
const getOrders = async (req, res) => {
    try {
        const orders = await Order.find({})
            .populate('salesRep', 'username')
            .sort({ date: -1 });
        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get order statistics
// @route   GET /api/orders/stats
// @access  Admin
const getOrderStats = async (req, res) => {
    try {
        const orders = await Order.find({});
        const totalRevenue = orders.reduce((acc, order) => acc + order.totalAmount, 0);

        // Get recent 5 orders
        const recentOrders = await Order.find({})
            .sort({ createdAt: -1 })
            .limit(5)
            .populate('salesRep', 'username');

        res.json({
            totalRevenue,
            totalOrders: orders.length,
            recentOrders
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { createOrder, getOrders, getOrderStats };
