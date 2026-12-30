const Customer = require('../models/Customer');
const Order = require('../models/Order');
const Product = require('../models/Product');
const RewardTransaction = require('../models/RewardTransaction');

async function createOrder(request, response, next) {
  try {
    const { mobile, customerName, orderedBy, items, redeemPoints = 0 } = request.body;
    const normalizedMobile = String(mobile || '').trim();
    const normalizedName = String(customerName || orderedBy || '').trim();

    if (!normalizedMobile || !normalizedName) {
      return response.status(400).json({ error: 'Mobile number and customer name are required' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return response.status(400).json({ error: 'At least one product is required' });
    }

    const productIds = [...new Set(items.map((item) => item.productId))];
    const products = await Product.find({
      _id: { $in: productIds },
      status: 'Approved',
    });
    if (products.length !== productIds.length) {
      return response.status(400).json({ error: 'One or more products are unavailable' });
    }

    let subtotal = 0;
    const orderItems = [];
    for (const item of items) {
      const quantity = Number(item.quantity);
      const product = products.find((entry) => entry._id.toString() === item.productId);
      if (!Number.isInteger(quantity) || quantity < 1) {
        return response.status(400).json({ error: 'Invalid product quantity' });
      }
      if (Number(product.stock) < quantity) {
        return response.status(400).json({ error: `Insufficient stock for ${product.name}` });
      }
      subtotal += Number(product.price) * quantity;
      orderItems.push({
        product: product._id,
        name: product.name,
        price: Number(product.price),
        quantity,
      });
    }

    subtotal = Math.round((subtotal + Number.EPSILON) * 100) / 100;
    let customer = await Customer.findOne({ mobile: normalizedMobile });
    if (customer) {
      if (!customer.name || customer.name === 'Unknown') {
        customer.name = normalizedName;
      }
    } else {
      customer = await Customer.create({
        name: normalizedName,
        mobile: normalizedMobile,
        rewardPoints: 0,
      });
    }

    const requestedRedemption = Math.max(0, Number(redeemPoints) || 0);
    const redeemedPoints = Math.round(Math.min(requestedRedemption, customer.rewardPoints, subtotal) * 100) / 100;
    const earnedPoints = Math.round((subtotal * 0.05 + Number.EPSILON) * 100) / 100;
    const finalPrice = Math.round((subtotal - redeemedPoints + Number.EPSILON) * 100) / 100;

    const now = new Date();
    const order = await Order.create({
      customer: customer._id,
      customerName: normalizedName,
      mobile: normalizedMobile,
      orderedBy: normalizedName,
      orderedOn: now,
      items: orderItems,
      subtotal,
      redeemedPoints,
      earnedPoints,
      finalPrice,
    });

    const balancePoints = Math.round(
      (customer.rewardPoints - redeemedPoints + earnedPoints + Number.EPSILON) * 100,
    ) / 100;
    customer.name = normalizedName;
    customer.rewardPoints = Math.max(0, balancePoints);
    await customer.save();

    await RewardTransaction.create({
      customer: customer._id,
      order: order._id,
      mobile: normalizedMobile,
      purchaseValue: subtotal,
      earnedPoints,
      redeemedPoints,
      balancePoints: customer.rewardPoints,
      createdOn: now,
    });

    for (const item of orderItems) {
      await Product.findByIdAndUpdate(
        item.product,
        { $inc: { stock: -item.quantity } },
        { runValidators: true },
      );
    }

    return response.status(201).json({
      order,
      customer: {
        name: customer.name,
        mobile: customer.mobile,
        rewardPoints: customer.rewardPoints,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function getSalesDashboard(request, response, next) {
  try {
    const requestedYear = Number(request.query.year);
    const year = Number.isInteger(requestedYear) && requestedYear > 2000
      ? requestedYear
      : new Date().getUTCFullYear();
    const yearStart = new Date(Date.UTC(year, 0, 1));
    const yearEnd = new Date(Date.UTC(year + 1, 0, 1));

    const [totals, monthlyRevenue, topProducts, approvedProducts, customerCount] =
      await Promise.all([
        Order.aggregate([
          { $match: { orderedOn: { $gte: yearStart, $lt: yearEnd } } },
          {
            $group: {
              _id: null,
              totalRevenue: { $sum: '$finalPrice' },
              orderCount: { $sum: 1 },
            },
          },
        ]),
        Order.aggregate([
          { $match: { orderedOn: { $gte: yearStart, $lt: yearEnd } } },
          {
            $group: {
              _id: { $month: '$orderedOn' },
              revenue: { $sum: '$finalPrice' },
            },
          },
          { $sort: { '_id': 1 } },
        ]),
        Order.aggregate([
          { $match: { orderedOn: { $gte: yearStart, $lt: yearEnd } } },
          { $unwind: '$items' },
          {
            $group: {
              _id: '$items.product',
              name: { $first: '$items.name' },
              quantitySold: { $sum: '$items.quantity' },
              revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
            },
          },
          { $sort: { quantitySold: -1, revenue: -1 } },
          { $limit: 4 },
          {
            $project: {
              _id: 0,
              productId: '$_id',
              name: 1,
              quantitySold: 1,
              revenue: 1,
            },
          },
        ]),
        Product.countDocuments({ status: 'Approved' }),
        Customer.countDocuments(),
      ]);

    const monthly = Array.from({ length: 12 }, (_, index) => {
      const match = monthlyRevenue.find((item) => item._id === index + 1);
      return {
        month: new Date(Date.UTC(year, index, 1)).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }),
        revenue: match ? Math.round((match.revenue + Number.EPSILON) * 100) / 100 : 0,
      };
    });

    const summary = totals[0] || { totalRevenue: 0, orderCount: 0 };
    return response.json({
      year,
      totalRevenue: Math.round((summary.totalRevenue + Number.EPSILON) * 100) / 100,
      orderCount: summary.orderCount,
      approvedProductCount: approvedProducts,
      customerCount,
      monthly,
      topProducts,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { createOrder, getSalesDashboard };
