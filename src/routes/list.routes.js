const express = require('express');
const router = express.Router({ mergeParams: true }); // mergeParams gives us :boardId

const { getLists, createList, updateList, deleteList } = require('../controllers/list.controller');
const { protect } = require('../middleware/auth');
const { requireBoardMember, requireBoardAdmin } = require('../middleware/authorize');
const { validate } = require('../middleware/validate');
const { body } = require('express-validator');

const listNameValidator = [
  body('name').trim().notEmpty().withMessage('List name is required').isLength({ max: 100 }),
];

router.use(protect);

router.get('/', requireBoardMember, getLists);
router.post('/', requireBoardMember, listNameValidator, validate, createList);
router.patch('/:listId', requireBoardMember, updateList);
router.delete('/:listId', requireBoardAdmin, deleteList);

module.exports = router;
