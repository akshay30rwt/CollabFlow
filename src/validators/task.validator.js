const { body } = require('express-validator');
const { TASK_PRIORITY } = require('../constants');

const createTaskValidator = [
  body('title')
    .trim()
    .notEmpty().withMessage('Task title is required')
    .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters'),

  body('list')
    .notEmpty().withMessage('List ID is required')
    .isMongoId().withMessage('Invalid list ID'),

  body('board')
    .notEmpty().withMessage('Board ID is required')
    .isMongoId().withMessage('Invalid board ID'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 5000 }).withMessage('Description cannot exceed 5000 characters'),

  body('priority')
    .optional()
    .isIn(Object.values(TASK_PRIORITY))
    .withMessage(`Priority must be one of: ${Object.values(TASK_PRIORITY).join(', ')}`),

  body('dueDate')
    .optional()
    .isISO8601().withMessage('Due date must be a valid ISO 8601 date'),

  body('labels')
    .optional()
    .isArray().withMessage('Labels must be an array'),

  body('assignees')
    .optional()
    .isArray().withMessage('Assignees must be an array'),
];

const updateTaskValidator = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 1, max: 200 }).withMessage('Title must be 1–200 characters'),

  body('priority')
    .optional()
    .isIn(Object.values(TASK_PRIORITY))
    .withMessage(`Priority must be one of: ${Object.values(TASK_PRIORITY).join(', ')}`),

  body('dueDate')
    .optional()
    .isISO8601().withMessage('Due date must be a valid ISO 8601 date'),
];

const moveTaskValidator = [
  body('listId')
    .notEmpty().withMessage('Target list ID is required')
    .isMongoId().withMessage('Invalid list ID'),

  body('position')
    .optional()
    .isInt({ min: 0 }).withMessage('Position must be a non-negative integer'),
];

module.exports = { createTaskValidator, updateTaskValidator, moveTaskValidator };
