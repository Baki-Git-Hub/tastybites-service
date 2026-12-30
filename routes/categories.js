const express = require('express');
const {
  getCategories,
  getAllCategories,
  getPendingCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  updateCategoryStatus,
} = require('../controllers/categories');

const router = express.Router();

router.get('/', getCategories);
router.get('/all', getAllCategories);
router.get('/pending', getPendingCategories);
router.post('/', createCategory);
router.put('/:id', updateCategory);
router.patch('/:id/status', updateCategoryStatus);
router.delete('/:id', deleteCategory);

module.exports = router;
