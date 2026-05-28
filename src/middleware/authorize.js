const Board = require('../models/Board');
const { sendError } = require('../utils/response');
const { ROLES, HTTP_STATUS } = require('../constants');

/**
 * Checks if the current user is an admin of the board (param: boardId)
 */
const requireBoardAdmin = async (req, res, next) => {
  try {
    const boardId = req.params.boardId || req.params.id || req.body.board;

    const board = await Board.findById(boardId);
    if (!board) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'Board not found.');
    }

    const isOwner = board.owner.toString() === req.user._id.toString();
    if (isOwner) {
      req.board = board;
      return next();
    }

    const member = board.members.find(
      (m) => m.user.toString() === req.user._id.toString()
    );

    if (!member || member.role !== ROLES.ADMIN) {
      return sendError(res, HTTP_STATUS.FORBIDDEN, 'Board admin access required.');
    }

    req.board = board;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Checks if the current user is a member of the board (any role)
 */
const requireBoardMember = async (req, res, next) => {
  try {
    const boardId = req.params.boardId || req.body.board;

    const board = await Board.findById(boardId);
    if (!board) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'Board not found.');
    }

    const isOwner = board.owner.toString() === req.user._id.toString();
    const isMember = board.members.some(
      (m) => m.user.toString() === req.user._id.toString()
    );

    if (!isOwner && !isMember) {
      return sendError(res, HTTP_STATUS.FORBIDDEN, 'You are not a member of this board.');
    }

    req.board = board;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { requireBoardAdmin, requireBoardMember };
