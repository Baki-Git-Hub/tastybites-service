const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      maxlength: [100, 'Category name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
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
    sourceCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
  },
  { versionKey: false },
);

categorySchema.index({ name: 1, status: 1 }, { unique: true });

module.exports = mongoose.model('Category', categorySchema);
