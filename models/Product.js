const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [150, 'Product name cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Product price cannot be negative'],
    },
    stock: {
      type: Number,
      required: [true, 'Product stock is required'],
      min: [0, 'Product stock cannot be negative'],
      default: 0,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product category is required'],
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    available: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: [
        'Pending for Approval',
        'Approved',
        'Rejected',
        'Hidden',
        'Deleted',
        'Inactive',
      ],
      default: 'Pending for Approval',
      required: true,
    },
    createdBy: {
      type: String,
      required: [true, 'Created by is required'],
      trim: true,
    },
    createdOn: {
      type: Date,
      default: Date.now,
      required: true,
    },
    updatedBy: {
      type: String,
      required: [true, 'Updated by is required'],
      trim: true,
    },
    updatedOn: {
      type: Date,
      default: Date.now,
      required: true,
    },
    sourceProductId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    action: {
      type: String,
      enum: ['Add', 'Edit'],
      default: 'Add',
      required: true,
    },
  },
  { versionKey: false },
);

module.exports = mongoose.model('Product', productSchema);
