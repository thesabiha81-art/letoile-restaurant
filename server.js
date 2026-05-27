const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS
app.use(cors());

// Parse JSON and form-urlencoded requests
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend assets from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Mount API routes
const menuRoutes = require('./server/routes/menu');
const bookingRoutes = require('./server/routes/bookings');
const adminRoutes = require('./server/routes/admin');

app.use('/api/menu', menuRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/reservations', bookingRoutes);
app.use('/api/admin', adminRoutes);

// Pretty-URL Routing for the client pages (removes the need for .html extensions)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/index.html'));
});

app.get('/menu', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/menu.html'));
});

app.get('/reservations', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/reservations.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/admin.html'));
});

// Fallback 404 handler for API routes
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, error: 'API endpoint not found.' });
});

// Wildcard fallback to serve index.html for client-side routing
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public/index.html'));
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ success: false, error: 'An unexpected internal server error occurred.' });
});

// Start listening
app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(` ✨ L'Étoile Fine Dining Restaurant Backend Loaded`);
  console.log(` 🍽️  Server is running on: http://localhost:${PORT}`);
  console.log(`====================================================`);
});
