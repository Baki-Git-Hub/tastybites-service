const express = require('express');
const { createOrder, getSalesDashboard } = require('../controllers/orders');

const router = express.Router();

router.get('/dashboard', getSalesDashboard);
router.post('/', createOrder);

module.exports = router;
