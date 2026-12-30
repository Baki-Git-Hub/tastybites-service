const mongoose = require('mongoose');

const rewardTransactionSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
    },
    mobile: { type: String, required: true, trim: true },
    purchaseValue: { type: Number, required: true, min: 0 },
    earnedPoints: { type: Number, required: true, min: 0 },
    redeemedPoints: { type: Number, required: true, min: 0 },
    balancePoints: { type: Number, required: true, min: 0 },
    createdOn: { type: Date, default: Date.now, required: true },
  },
  { versionKey: false },
);

module.exports = mongoose.model('RewardTransaction', rewardTransactionSchema);
