const express = require('express');
const router = express.Router();
const { createOrder, getOrders, getOrderStats } = require('../controllers/orderController');

router.route('/stats').get(getOrderStats);
router.route('/').post(createOrder).get(getOrders);

module.exports = router;
