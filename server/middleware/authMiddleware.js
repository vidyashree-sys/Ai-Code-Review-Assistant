const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const match = authorization.match(/^Bearer\s+(\S+)$/i);
  if (!match) {
    return res.status(401).json({ message: 'Not authorized, no valid bearer token provided' });
  }

  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is not configured');
    return res.status(500).json({ message: 'Authentication is not configured on the server' });
  }

  let decoded;
  try {
    decoded = jwt.verify(match[1], process.env.JWT_SECRET);
  } catch (error) {
    const message = error.name === 'TokenExpiredError'
      ? 'Your session has expired. Please sign in again.'
      : 'Your session is invalid. Please sign in again.';
    return res.status(401).json({ message });
  }

  if (!decoded || typeof decoded !== 'object' || typeof decoded.id !== 'string') {
    return res.status(401).json({ message: 'Your session is invalid. Please sign in again.' });
  }

  try {
    req.user = await User.findById(decoded.id).select('-password -profileImage');
    if (!req.user) {
      return res.status(401).json({ message: 'Your account could not be found. Please sign in again.' });
    }
    return next();
  } catch (error) {
    console.error('Authentication user lookup failed:', error.message);
    return res.status(500).json({ message: 'Could not verify your account. Please try again.' });
  }
};

module.exports = { protect };