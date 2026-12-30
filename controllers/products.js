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
    action: 'Add',
    status: 'Pending for Approval',
    createdBy,
    createdOn: now,
    updatedBy: body.updatedBy || createdBy,
    updatedOn: now,
  };
}

async function getProducts(request, response, next) {
  try {
    const status = request.query.status || 'Approved';
    if (!VALID_STATUSES.includes(status)) {
      return response.status(400).json({ error: 'Invalid product status' });
    }

    const products = await Product.find({ status })
      .populate('category', 'name')
      .sort({ createdOn: -1 });
    response.json(products);
  } catch (error) {
    next(error);
  }
}

async function getPendingProducts(_request, response, next) {
  try {
    const products = await Product.find({
      status: PENDING_STATUS,
    })
      .populate('category', 'name')
      .sort({ createdOn: -1 });

    response.json(products);
  } catch (error) {
    next(error);
  }
}

async function ensureCategoryExists(categoryId) {
  if (!categoryId) {
    return;
  }

  const category = await Category.exists({ _id: categoryId });
  if (!category) {
    const error = new Error('Category not found');
    error.status = 400;
    throw error;
  }
}

async function createProduct(request, response, next) {
  try {
    const body = createAudit(request.body);
    await ensureCategoryExists(body.category);
    const product = await Product.create(body);
    response.status(201).json(product);
  } catch (error) {
    next(error);
  }
}

async function updateProduct(request, response, next) {
  try {
    const sourceProductId = request.body.sourceProductId || request.params.id;
    const sourceProduct = await Product.findById(sourceProductId);
    if (!sourceProduct) {
      return response.status(404).json({ error: 'Product not found' });
    }

    const updatedBy = request.body.updatedBy
      || request.body.createdBy
      || 'Admin';
    const now = new Date();
    const category = request.body.category || sourceProduct.category;
    await ensureCategoryExists(category);

    const product = await Product.create({
      name: request.body.name ?? sourceProduct.name,
      description: request.body.description ?? sourceProduct.description,
      price: request.body.price ?? sourceProduct.price,
      stock: request.body.stock ?? sourceProduct.stock,
      category,
      imageUrl: request.body.imageUrl ?? sourceProduct.imageUrl,
      available: request.body.available ?? sourceProduct.available,
      status: PENDING_STATUS,
      createdBy: updatedBy,
      createdOn: now,
      updatedBy,
      updatedOn: now,
      sourceProductId: sourceProduct._id,
      action: 'Edit',
    });

    return response.status(201).json(product);
  } catch (error) {
    return next(error);
  }
}

async function updateProductStock(request, response, next) {
  try {
    const stock = Number(request.body.stock);
    if (!Number.isFinite(stock) || stock < 0) {
      return response.status(400).json({
        error: 'Stock must be a non-negative number',
      });
    }

    const product = await Product.findByIdAndUpdate(
      request.params.id,
      {
        $inc: { stock },
        $set: {
          updatedBy: request.body.updatedBy || 'Admin',
          updatedOn: new Date(),
        },
      },
      { new: true, runValidators: true },
    );

    if (!product) {
      return response.status(404).json({ error: 'Product not found' });
    }

    return response.json(product);
  } catch (error) {
    return next(error);
  }
}

async function deleteProduct(request, response, next) {
  try {
    const product = await Product.findByIdAndUpdate(
      request.params.id,
      {
        status: 'Deleted',
        updatedBy: request.body.updatedBy || 'Admin',
        updatedOn: new Date(),
      },
      { new: true, runValidators: true },
    );

    if (!product) {
      return response.status(404).json({ error: 'Product not found' });
    }

    return response.json({
      message: 'Product deleted',
      product,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateProductStatus(request, response, next) {
  try {
    const { status, updatedBy } = request.body;
    if (!VALID_STATUSES.includes(status)) {
      return response.status(400).json({ error: 'Invalid product status' });
    }

    const existingProduct = await Product.findById(request.params.id);
    if (!existingProduct) {
      return response.status(404).json({ error: 'Product not found' });
    }

    const now = new Date();
    const product = await Product.findByIdAndUpdate(
      request.params.id,
      {
        status,
        updatedBy: updatedBy || 'Approver',
        updatedOn: now,
      },
      { new: true, runValidators: true },
    );

    if (status === 'Approved' && existingProduct.sourceProductId) {
      await Product.findByIdAndUpdate(
        existingProduct.sourceProductId,
        {
          status: 'Inactive',
          updatedBy: updatedBy || 'Approver',
          updatedOn: now,
        },
        { runValidators: true },
      );
    }

    return response.json(product);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getProducts,
  getPendingProducts,
  createProduct,
  updateProduct,
  updateProductStock,
  deleteProduct,
  updateProductStatus,
};
