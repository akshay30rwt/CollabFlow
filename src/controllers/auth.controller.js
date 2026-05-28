const User = require('../models/User');
const { generateToken } = require('../utils/jwt');
const { sendSuccess, sendError } = require('../utils/response');
const { HTTP_STATUS } = require('../constants');

/**
 * POST /api/auth/register
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return sendError(res, HTTP_STATUS.CONFLICT, 'Email is already registered.');
    }

    const user = await User.create({ name, email, password });

    const token = generateToken({ id: user._id });

    return sendSuccess(res, HTTP_STATUS.CREATED, 'Registration successful.', {
      user,
      token,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return sendError(res, HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password.');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return sendError(res, HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password.');
    }

    if (!user.isActive) {
      return sendError(res, HTTP_STATUS.FORBIDDEN, 'Your account has been deactivated.');
    }

    const token = generateToken({ id: user._id });

    // Remove password from output
    user.password = undefined;

    return sendSuccess(res, HTTP_STATUS.OK, 'Login successful.', { user, token });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/auth/me
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    return sendSuccess(res, HTTP_STATUS.OK, 'Profile fetched.', { user });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe };
