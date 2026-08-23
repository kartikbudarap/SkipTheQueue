const jwt = require('jsonwebtoken');

const User = require('../models/User');

function getTokenFromRequest(req) {
  return req.header('Authorization')?.replace('Bearer ', '');
}

async function auth(req, res, next) {
  try {
    const token = getTokenFromRequest(req);

    if (!token) {
      return res.status(401).json({
        error: 'Access denied. No token provided.'
      });
    }

    const tokenData = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(tokenData.userId).select('-password');

    if (!user) {
      return res.status(401).json({
        error: 'Token is not valid. User not found.'
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token.' });
    }

    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired.' });
    }

    return res.status(500).json({
      error: 'Server error in authentication.'
    });
  }
}

function authorize(...allowedRoles) {
  return function checkUserRole(req, res, next) {
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. ${req.user.role} role is not authorized.`
      });
    }

    return next();
  };
}

module.exports = { auth, authorize };
