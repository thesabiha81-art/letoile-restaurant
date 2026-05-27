// Super simple, secure token authentication for the restaurant management dashboard
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'etoile2026';
const ADMIN_TOKEN = 'letoile-premium-admin-session-token-2026';

// POST /api/admin/login
exports.login = (req, res) => {
  const { password } = req.body;

  if (!password) {
    return res.status(400).json({ success: false, error: 'Password is required.' });
  }

  if (password === ADMIN_PASSWORD) {
    // Return token in response
    res.json({
      success: true,
      message: 'Authentication successful.',
      token: ADMIN_TOKEN
    });
  } else {
    res.status(401).json({ success: false, error: 'Incorrect password. Access denied.' });
  }
};

// GET /api/admin/verify
exports.verify = (req, res) => {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader === `Bearer ${ADMIN_TOKEN}`) {
    res.json({ success: true, message: 'Session verified.' });
  } else {
    res.status(401).json({ success: false, error: 'Unauthorized session.' });
  }
};

// Middleware to protect admin routes
exports.protect = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader === `Bearer ${ADMIN_TOKEN}`) {
    next();
  } else {
    res.status(401).json({ success: false, error: 'Access denied. Administrator privileges required.' });
  }
};
