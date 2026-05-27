const fs = require('fs');
const path = require('path');

const bookingsFilePath = path.join(__dirname, '../data/bookings.json');

// Seating zones capacities
const ZONE_CAPACITIES = {
  salle: { name: 'The Grand Hall', maxGuests: 24 },
  jardin: { name: 'The Garden of Stars', maxGuests: 16 },
  chef: { name: 'The Chef\'s Table', maxGuests: 8 }
};

// Supported time slots
const TIME_SLOTS = ['17:00', '19:00', '21:00'];

const readBookingsFile = () => {
  try {
    const data = fs.readFileSync(bookingsFilePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading bookings file:', error);
    return [];
  }
};

const writeBookingsFile = (data) => {
  try {
    fs.writeFileSync(bookingsFilePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Error writing bookings file:', error);
    return false;
  }
};

// Calculate remaining seats for a given date, time, and zone
const getRemainingSeats = (bookings, date, time, zone) => {
  const zoneLimit = ZONE_CAPACITIES[zone]?.maxGuests || 0;
  
  // Sum up guests for all confirmed, pending, or seated bookings in this slot
  const currentGuests = bookings
    .filter(b => b.date === date && b.time === time && b.zone === zone && b.status !== 'cancelled' && b.status !== 'declined')
    .reduce((sum, b) => sum + Number(b.guests), 0);

  return Math.max(0, zoneLimit - currentGuests);
};

// GET /api/bookings/available
exports.checkAvailability = (req, res) => {
  const { date, time, guests, zone } = req.query;

  if (!date || !time || !guests || !zone) {
    return res.status(400).json({ success: false, error: 'Please provide date, time, guests count, and seating zone.' });
  }

  if (!ZONE_CAPACITIES[zone]) {
    return res.status(400).json({ success: false, error: 'Invalid seating zone. Must be salle, jardin, or chef.' });
  }

  if (!TIME_SLOTS.includes(time)) {
    return res.status(400).json({ success: false, error: 'Invalid time slot. Standard dinner slots are 17:00, 19:00, and 21:00.' });
  }

  const guestCount = Number(guests);
  if (isNaN(guestCount) || guestCount <= 0) {
    return res.status(400).json({ success: false, error: 'Guests count must be a positive integer.' });
  }

  const bookings = readBookingsFile();
  const remainingSeats = getRemainingSeats(bookings, date, time, zone);

  res.json({
    success: true,
    available: remainingSeats >= guestCount,
    remainingSeats,
    zoneLimit: ZONE_CAPACITIES[zone].maxGuests
  });
};

// POST /api/bookings (Create a booking)
exports.createBooking = (req, res) => {
  const { name, email, phone, date, time, guests, zone, requests } = req.body;

  // Basic validation
  if (!name || !email || !phone || !date || !time || !guests || !zone) {
    return res.status(400).json({ success: false, error: 'All fields (name, email, phone, date, time, guests, zone) are required.' });
  }

  if (!ZONE_CAPACITIES[zone]) {
    return res.status(400).json({ success: false, error: 'Invalid seating zone.' });
  }

  if (!TIME_SLOTS.includes(time)) {
    return res.status(400).json({ success: false, error: 'Invalid time slot.' });
  }

  const guestCount = Number(guests);
  if (isNaN(guestCount) || guestCount <= 0 || guestCount > 8) {
    return res.status(400).json({ success: false, error: 'Guests count must be between 1 and 8 per online booking.' });
  }

  const bookings = readBookingsFile();
  
  // Double check capacity to prevent race conditions
  const remainingSeats = getRemainingSeats(bookings, date, time, zone);
  if (remainingSeats < guestCount) {
    return res.status(400).json({ 
      success: false, 
      error: `Apologies. Only ${remainingSeats} seat(s) are remaining in ${ZONE_CAPACITIES[zone].name} for this time slot.` 
    });
  }

  const newBooking = {
    id: `RSV-${Date.now().toString(36).toUpperCase()}`,
    name,
    email,
    phone,
    date,
    time,
    guests: guestCount,
    zone,
    zoneName: ZONE_CAPACITIES[zone].name,
    requests: requests || '',
    status: 'confirmed', // Set to confirmed for instant booking delight
    createdAt: new Date().toISOString()
  };

  bookings.push(newBooking);
  const success = writeBookingsFile(bookings);

  if (success) {
    res.status(201).json({ 
      success: true, 
      message: 'Your reservation has been confirmed successfully.', 
      data: newBooking 
    });
  } else {
    res.status(500).json({ success: false, error: 'Failed to save your reservation. Please try again.' });
  }
};

// GET /api/bookings (Admin Protected)
exports.getBookings = (req, res) => {
  const bookings = readBookingsFile();
  // Sort by date ascending, then time ascending
  const sortedBookings = bookings.sort((a, b) => {
    const dateComparison = a.date.localeCompare(b.date);
    if (dateComparison !== 0) return dateComparison;
    return a.time.localeCompare(b.time);
  });
  
  res.json({ success: true, count: sortedBookings.length, data: sortedBookings });
};

// PATCH /api/bookings/:id/status (Admin Protected)
exports.updateBookingStatus = (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const validStatuses = ['pending', 'confirmed', 'seated', 'cancelled', 'declined'];
  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({ success: false, error: 'Invalid status. Must be pending, confirmed, seated, cancelled, or declined.' });
  }

  const bookings = readBookingsFile();
  const bookingIndex = bookings.findIndex(b => b.id === id);

  if (bookingIndex === -1) {
    return res.status(404).json({ success: false, error: `Booking with id ${id} not found.` });
  }

  bookings[bookingIndex].status = status;
  const success = writeBookingsFile(bookings);

  if (success) {
    res.json({ 
      success: true, 
      message: `Booking status updated successfully to ${status}.`, 
      data: bookings[bookingIndex] 
    });
  } else {
    res.status(500).json({ success: false, error: 'Failed to update booking status.' });
  }
};
