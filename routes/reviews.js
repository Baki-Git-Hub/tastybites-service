const express = require('express');
const {
  submitPurchaseReview,
  getTopReviewers,
  getCustomerReviewComments,
} = require('../controllers/reviews');

const router = express.Router();

router.post('/', submitPurchaseReview);
router.get('/top', getTopReviewers);
router.get('/customer/:id', getCustomerReviewComments);

module.exports = router;
