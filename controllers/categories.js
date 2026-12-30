const Category = require('../models/Category');
const Product = require('../models/Product');

const VALID_STATUSES = [
  'Pending for Approval',
  'Approved',
  'Rejected',
  'Hidden',
  'Deleted',
  'Inactive',
];

const PENDING_STATUS = 'Pending for Approval';

function createAudit(body) {
  const createdBy = body.createdBy || 'Admin';
  const now = new Date();

  return {
    ...body,
    status: 'Pending for Approval',
    createdBy,
    createdOn: now,
    updatedBy: body.updatedBy || createdBy,
    updatedOn: now,
  };
}

async function getCategories(request, response, next) {
  try {
    const status = request.query.status || 'Approved';
    if (!VALID_STATUSES.includes(status)) {
      return response.status(400).json({ error: 'Invalid category status' });
    }

    const categories = await Category.find({ status }).sort({ name: 1 });
    response.json(categories);
  } catch (error) {
    next(error);
  }
}

async function getAllCategories(_request, response, next) {
  try {
    const categories = await Category.find().sort({ name: 1 });
    response.json(categories);
  } catch (error) {
    next(error);
  }
}

async function getPendingCategories(_request, response, next) {
  try {
    const categories = await Category.find({
      status: PENDING_STATUS,
    }).sort({ createdOn: -1 });

    response.json(categories);
  } catch (error) {
    next(error);
  }
}

async function createCategory(request, response, next) {
  try {
    const category = await Category.create(createAudit(request.body));
    response.status(201).json(category);
  } catch (error) {
    next(error);
  }
}

async function updateCategory(request, response, next) {
  let sourceCategory;
  let sourceCategoryId;

  try {
    sourceCategoryId = request.body.sourceCategoryId;

    if (sourceCategoryId) {
      sourceCategory = await Category.findById(sourceCategoryId);
      if (!sourceCategory) {
        return response.status(400).json({
          error: 'Source category not found',
        });
      }
    }

    const updatedBy = request.body.updatedBy
      || request.body.createdBy
      || 'Admin';
    const updatedOn = new Date();

    if (sourceCategory) {
      await Category.findByIdAndUpdate(
        sourceCategoryId,
        {
          status: 'Inactive',
          updatedBy,
          updatedOn,
        },
        { runValidators: true },
      );
    }

    const update = {
      ...request.body,
      status: 'Pending for Approval',
      updatedBy,
      updatedOn,
    };

    const category = await Category.findByIdAndUpdate(
      request.params.id,
      update,
      { new: true, runValidators: true },
    );

    if (!category) {
      if (sourceCategory) {
        await Category.findByIdAndUpdate(
          sourceCategoryId,
          {
            status: sourceCategory.status,
            updatedBy: sourceCategory.updatedBy,
            updatedOn: sourceCategory.updatedOn,
          },
          { runValidators: true },
        );
      }
      return response.status(404).json({ error: 'Category not found' });
    }

    return response.json(category);
  } catch (error) {
    if (sourceCategory) {
      await Category.findByIdAndUpdate(
        sourceCategoryId,
        {
          status: sourceCategory.status,
          updatedBy: sourceCategory.updatedBy,
          updatedOn: sourceCategory.updatedOn,
        },
        { runValidators: true },
      );
    }
    return next(error);
  }
}

async function deleteCategory(request, response, next) {
  try {
    const productCount = await Product.countDocuments({
      category: request.params.id,
      status: { $ne: 'Deleted' },
    });

    if (productCount > 0) {
      return response.status(409).json({
        error: 'Category cannot be deleted while products reference it',
      });
    }

    const category = await Category.findByIdAndUpdate(
      request.params.id,
      {
        status: 'Deleted',
        updatedBy: request.body.updatedBy || 'Admin',
        updatedOn: new Date(),
      },
      { new: true, runValidators: true },
    );

    if (!category) {
      return response.status(404).json({ error: 'Category not found' });
    }

    return response.json({
      message: 'Category deleted',
      category,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateCategoryStatus(request, response, next) {
  try {
    const { status, updatedBy } = request.body;
    if (!VALID_STATUSES.includes(status)) {
      return response.status(400).json({ error: 'Invalid category status' });
    }

    const existingCategory = await Category.findById(request.params.id);
    if (!existingCategory) {
      return response.status(404).json({ error: 'Category not found' });
    }

    if (status === 'Approved' && existingCategory.sourceCategoryId) {
      await Category.findByIdAndUpdate(
        existingCategory.sourceCategoryId,
        {
          status: 'Inactive',
          updatedBy: updatedBy || 'Approver',
          updatedOn: new Date(),
        },
        { runValidators: true },
      );
    }

    const category = await Category.findByIdAndUpdate(
      request.params.id,
      {
        status,
        updatedBy: updatedBy || 'Approver',
        updatedOn: new Date(),
      },
      { new: true, runValidators: true },
    );

    return response.json(category);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getCategories,
  getAllCategories,
  getPendingCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  updateCategoryStatus,
};
