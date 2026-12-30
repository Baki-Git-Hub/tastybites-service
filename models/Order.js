const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewDescription: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    customerName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    orderedBy: { type: String, required: true, trim: true },
    orderedOn: { type: Date, default: Date.now, required: true },
    items: { type: [orderItemSchema], required: true },
    reviewDescription: { type: String, trim: true, maxlength: 1000, default: '' },
    subtotal: { type: Number, required: true, min: 0 },
    redeemedPoints: { type: Number, default: 0, min: 0 },
    earnedPoints: { type: Number, required: true, min: 0 },
    finalPrice: { type: Number, required: true, min: 0 },
  },
  { timestamps: true, versionKey: false },
);

module.exports = mongoose.model('Order', orderSchema);
