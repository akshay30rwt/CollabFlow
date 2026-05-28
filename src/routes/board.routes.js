const express = require('express');
const router = express.Router();

const {
  getBoards,
  getBoardById,
  createBoard,
  updateBoard,
  deleteBoard,
  addMember,
  removeMember,
} = require('../controllers/board.controller');

const { protect } = require('../middleware/auth');
const { requireBoardAdmin } = require('../middleware/authorize');
const { createBoardValidator, updateBoardValidator, mongoIdValidator } = require('../validators/board.validator');
const { validate } = require('../middleware/validate');
const { body } = require('express-validator');

router.use(protect); // All board routes require auth

router.get('/', getBoards);
router.post('/', createBoardValidator, validate, createBoard);

router.get('/:id', mongoIdValidator('id'), validate, getBoardById);
router.patch('/:id', mongoIdValidator('id'), validate, requireBoardAdmin, updateBoardValidator, validate, updateBoard);
router.delete('/:id', mongoIdValidator('id'), validate, requireBoardAdmin, deleteBoard);

// Member management (admin only)
router.post(
  '/:boardId/members',
  requireBoardAdmin,
  [body('email').isEmail().withMessage('Valid email required')],
  validate,
  addMember
);
router.delete('/:boardId/members/:userId', requireBoardAdmin, removeMember);

module.exports = router;
