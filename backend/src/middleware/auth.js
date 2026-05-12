const jwt = require('jsonwebtoken');
require('dotenv').config();

// Middleware that verifies the JWT token from the Authorization header
// and attaches the decoded user payload to req.user
function authenticateToken(req, res, next) {
  const header = req.headers['authorization'];

  if (!header) {
    return res.status(401).json({ error: 'Token nije pronađen' });
  }

  // Extract token from "Bearer <token>" format
  const token = header.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token nije validan' });
  }
}

module.exports = authenticateToken;
