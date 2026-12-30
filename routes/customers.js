const express = require('express');
const {
  getCustomerByMobile,
  getCustomers,
  getCustomerOrders,
} = require('../controllers/customers');

const router = express.Router();

router.get('/', getCustomers);
router.get('/:id/orders', getCustomerOrders);
router.get('/:mobile', getCustomerByMobile);

module.exports = router;
