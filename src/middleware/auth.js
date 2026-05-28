const { verifyToken } = require('../utils/jwt');
const { sendError } = require('../utils/response');
const User = require('../models/User');
const { HTTP_STATUS } = require('../constants');

const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return sendError(res, HTTP_STATUS.UNAUTHORIZED, 'Access denied. No token provided.');
    }

    const decoded = verifyToken(token);

    const user = await User.findById(decoded.id).select('-password');
    if (!user || !user.isActive) {
      return sendError(res, HTTP_STATUS.UNAUTHORIZED, 'User not found or account deactivated.');
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return sendError(res, HTTP_STATUS.UNAUTHORIZED, 'Token has expired. Please login again.');
    }
    if (error.name === 'JsonWebTokenError') {
      return sendError(res, HTTP_STATUS.UNAUTHORIZED, 'Invalid token.');
    }
    next(error);
  }
};

module.exports = { protect };
