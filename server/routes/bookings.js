const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const adminController = require('../controllers/adminController');

// Public routes
router.get('/available', bookingController.checkAvailability);
router.post('/', bookingController.createBooking);

// Admin-only routes
router.get('/', adminController.protect, bookingController.getBookings);
router.patch('/:id/status', adminController.protect, bookingController.updateBookingStatus);

module.exports = router;
