const { validationResult } = require('express-validator');
const { sendError } = require('../utils/response');
const { HTTP_STATUS } = require('../constants');

/**
 * Middleware to check express-validator results and short-circuit on error
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({
      field: e.path,
      message: e.msg,
    }));
    return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Validation failed.', formatted);
  }
  next();
};

module.exports = { validate };
