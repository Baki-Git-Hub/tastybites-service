const Order = require('../models/Order');
const Customer = require('../models/Customer');

async function submitPurchaseReview(request, response, next) {
  try {
    const { mobile, orderId, reviewDescription = '', reviews } = request.body;
    const normalizedMobile = String(mobile || '').trim();

    if (!normalizedMobile) {
      return response.status(400).json({ error: 'Mobile number is required' });
    }
    if (!orderId) {
      return response.status(400).json({ error: 'Order ID is required' });
    }
    if (!Array.isArray(reviews) || reviews.length === 0) {
      return response.status(400).json({ error: 'At least one product review is required' });
    }

    const order = await Order.findOne({ _id: orderId, mobile: normalizedMobile });
    if (!order) {
      return response.status(404).json({ error: 'Purchase order not found' });
    }
    if (reviews.length !== order.items.length) {
      return response.status(400).json({
        error: 'A rating or feedback entry is required for every purchased product',
      });
    }
    if (String(order.reviewDescription || '').trim()
      || order.items.some((item) => Number(item.rating || 0) > 0)) {
      return response.status(409).json({
        error: 'A review has already been submitted for this purchase',
      });
    }

    for (const review of reviews) {
      const rating = Number(review.rating);
      if (!Number.isInteger(rating) || rating < 0 || rating > 5) {
        return response.status(400).json({ error: 'Rating must be a whole number from 0 to 5' });
      }

      const item = order.items.find((entry) =>
        String(entry.product) === String(review.productId)
        || entry.name === review.productName,
      );
      if (!item) {
        return response.status(400).json({ error: 'One or more products are not in this purchase' });
      }
      item.rating = rating;
      item.reviewDescription = '';
    }
    order.reviewDescription = String(reviewDescription || '').trim();

    await order.save();
    return response.status(200).json({
      message: 'Rating and review submitted successfully',
      orderId: order._id,
    });
  } catch (error) {
    return next(error);
  }
}

async function getTopReviewers(request, response, next) {
  try {
    const limit = Math.min(Math.max(Number(request.query.limit) || 10, 1), 50);
    const now = new Date();
    const period = String(request.query.period || 'all').toLowerCase();
    const match = {};

    if (period === 'month') {
      match.orderedOn = {
        $gte: new Date(now.getFullYear(), now.getMonth(), 1),
        $lt: new Date(now.getFullYear(), now.getMonth() + 1, 1),
      };
    }

    const reviews = await Order.aggregate([
      { $match: match },
      { $unwind: '$items' },
      {
        $match: {
          $or: [
            { 'items.rating': { $gt: 0 } },
            { reviewDescription: { $ne: '' } },
          ],
        },
      },
      {
        $group: {
          _id: '$customer',
          reviewCount: { $sum: 1 },
          averageRating: {
            $avg: {
              $cond: [
                { $gt: ['$items.rating', 0] },
                '$items.rating',
                null,
              ],
            },
          },
          latestReviewOn: { $max: '$orderedOn' },
        },
      },
      { $sort: { reviewCount: -1, averageRating: -1, latestReviewOn: -1 } },
      { $limit: limit },
    ]);

    const customerIds = reviews.map((review) => review._id);
    const customers = await Customer.find({ _id: { $in: customerIds } }).lean();
    const customersById = new Map(
      customers.map((customer) => [customer._id.toString(), customer]),
    );

    return response.json(reviews.map((review) => {
      const customer = customersById.get(review._id?.toString());
      return {
        customerId: review._id,
        name: customer?.name || 'Unknown customer',
        mobile: customer?.mobile || '',
        reviewCount: review.reviewCount,
        averageRating: Number(Number(review.averageRating || 0).toFixed(1)),
        latestReviewOn: review.latestReviewOn,
      };
    }));
  } catch (error) {
    return next(error);
  }
}

async function getCustomerReviewComments(request, response, next) {
  try {
    const customer = await Customer.findById(request.params.id).lean();
    if (!customer) {
      return response.status(404).json({ error: 'Customer not found' });
    }

    const orders = await Order.find({ customer: customer._id })
      .sort({ orderedOn: -1 })
      .lean();

    const comments = orders
      .filter((order) =>
        String(order.reviewDescription || '').trim()
        || order.items.some((item) => Number(item.rating || 0) > 0),
      )
      .map((order) => ({
        orderId: order._id,
        reviewedOn: order.orderedOn,
        feedback: String(order.reviewDescription || '').trim(),
        products: order.items
          .filter((item) => Number(item.rating || 0) > 0)
          .map((item) => ({
            productName: item.name,
            rating: Number(item.rating || 0),
          })),
      }));
    return response.json({
      customer: {
        customerId: customer._id,
        name: customer.name,
        mobile: customer.mobile,
      },
      comments,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { submitPurchaseReview, getTopReviewers, getCustomerReviewComments };
