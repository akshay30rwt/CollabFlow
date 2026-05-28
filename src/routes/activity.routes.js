const express = require('express');
const router = express.Router({ mergeParams: true });

const { getBoardActivity } = require('../controllers/activity.controller');
const { protect } = require('../middleware/auth');
const { requireBoardMember } = require('../middleware/authorize');

router.use(protect, requireBoardMember);

router.get('/', getBoardActivity);

module.exports = router;
