const { body, param } = require('express-validator');

const createBoardValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('Board name is required')
    .isLength({ max: 100 }).withMessage('Board name cannot exceed 100 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters'),
];

const updateBoardValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 }).withMessage('Board name must be 1–100 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters'),
];

const mongoIdValidator = (field = 'id') => [
  param(field).isMongoId().withMessage(`Invalid ${field} format`),
];

module.exports = { createBoardValidator, updateBoardValidator, mongoIdValidator };
