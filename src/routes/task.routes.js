const express = require('express');
const router = express.Router({ mergeParams: true });

const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  moveTask,
  deleteTask,
} = require('../controllers/task.controller');

const { protect } = require('../middleware/auth');
const { requireBoardMember } = require('../middleware/authorize');
const { validate } = require('../middleware/validate');
const { createTaskValidator, updateTaskValidator, moveTaskValidator } = require('../validators/task.validator');

router.use(protect, requireBoardMember);

router.get('/', getTasks);
router.post('/', createTaskValidator, validate, createTask);

router.get('/:taskId', getTaskById);
router.patch('/:taskId', updateTaskValidator, validate, updateTask);
router.patch('/:taskId/move', moveTaskValidator, validate, moveTask);
router.delete('/:taskId', deleteTask);

module.exports = router;
