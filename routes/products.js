const express = require('express');
const {
  getProducts,
  getPendingProducts,
  createProduct,
  updateProduct,
  updateProductStock,
  deleteProduct,
  updateProductStatus,
} = require('../controllers/products');

const router = express.Router();

router.get('/', getProducts);
router.get('/pending', getPendingProducts);
router.post('/', createProduct);
router.put('/:id', updateProduct);
router.patch('/:id/stock', updateProductStock);
router.patch('/:id/status', updateProductStatus);
router.delete('/:id', deleteProduct);

module.exports = router;
