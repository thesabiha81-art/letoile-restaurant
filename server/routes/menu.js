const express = require('express');
const router = express.Router();
const menuController = require('../controllers/menuController');
const adminController = require('../controllers/adminController');

// Public routes
router.get('/', menuController.getMenu);

// Admin-only routes
router.post('/', adminController.protect, menuController.createMenuItem);
router.put('/:id', adminController.protect, menuController.updateMenuItem);
router.delete('/:id', adminController.protect, menuController.deleteMenuItem);

module.exports = router;
