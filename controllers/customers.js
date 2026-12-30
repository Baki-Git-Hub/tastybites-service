const Customer = require('../models/Customer');
const Order = require('../models/Order');

async function getCustomerByMobile(request, response, next) {
  try {
    const mobile = String(request.params.mobile || '').trim();
    if (!mobile) {
      return response.status(400).json({ error: 'Mobile number is required' });
    }

    const customer = await Customer.findOne({ mobile });
    if (!customer) {
      return response.status(404).json({ error: 'Customer not found' });
    }

    return response.json({
      _id: customer._id,
      name: customer.name,
      mobile: customer.mobile,
      rewardPoints: customer.rewardPoints,
    });
  } catch (error) {
    return next(error);
  }
}

async function getCustomers(request, response, next) {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 });
    const customerIds = customers.map((customer) => customer._id);
    const summaries = await Order.aggregate([
      { $match: { customer: { $in: customerIds } } },
      {
        $group: {
          _id: '$customer',
          orders: { $sum: 1 },
          purchaseValue: { $sum: '$subtotal' },
        },
      },
    ]);

    const summaryByCustomer = new Map(
      summaries.map((item) => [item._id.toString(), item]),
    );

    return response.json(customers.map((customer) => {
      const summary = summaryByCustomer.get(customer._id.toString());
      return {
        _id: customer._id,
        name: customer.name,
        mobile: customer.mobile,
        rewardPoints: customer.rewardPoints,
        joined: customer.createdAt,
        orders: summary?.orders || 0,
        purchaseValue: summary?.purchaseValue || 0,
      };
    }));
  } catch (error) {
    return next(error);
  }
}

async function getCustomerOrders(request, response, next) {
  try {
    const customer = await Customer.findById(request.params.id);
    if (!customer) {
      return response.status(404).json({ error: 'Customer not found' });
    }

    const orders = await Order.find({ customer: customer._id })
      .sort({ orderedOn: -1 })
      .lean();

    return response.json(orders.map((order) => ({
      _id: order._id,
      orderedOn: order.orderedOn,
      orderValue: order.finalPrice,
      subtotal: order.subtotal,
      reviewDescription: order.reviewDescription || '',
      items: order.items.map((item) => ({
        productId: item.product,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        rating: item.rating || 0,
        reviewDescription: item.reviewDescription || '',
      })),
    })));
  } catch (error) {
    return next(error);
  }
}

module.exports = { getCustomerByMobile, getCustomers, getCustomerOrders };
