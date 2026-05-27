const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');

// Public route for login
router.post('/login', adminController.login);

// Protected verification route
router.get('/verify', adminController.verify);

module.exports = router;
