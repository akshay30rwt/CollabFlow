const Board = require('../models/Board');
const List = require('../models/List');
const User = require('../models/User');
const { sendSuccess, sendError, paginationMeta } = require('../utils/response');
const { logActivity } = require('../utils/activityLogger');
const { ACTIVITY_TYPES, DEFAULT_LISTS, HTTP_STATUS, ROLES } = require('../constants');

/**
 * GET /api/boards
 * Returns all boards where user is owner or member
 */
const getBoards = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const skip = (page - 1) * limit;

    const query = {
      isArchived: false,
      $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
    };

    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    const [boards, total] = await Promise.all([
      Board.find(query)
        .populate('owner', 'name email avatar')
        .populate('members.user', 'name email avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Board.countDocuments(query),
    ]);

    return sendSuccess(res, HTTP_STATUS.OK, 'Boards fetched.', { boards }, paginationMeta(total, page, limit));
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/boards/:id
 */
const getBoardById = async (req, res, next) => {
  try {
    const board = await Board.findById(req.params.id)
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar');

    if (!board || board.isArchived) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'Board not found.');
    }

    const isMember =
      board.owner._id.toString() === req.user._id.toString() ||
      board.members.some((m) => m.user._id.toString() === req.user._id.toString());

    if (!isMember) {
      return sendError(res, HTTP_STATUS.FORBIDDEN, 'Access denied.');
    }

    return sendSuccess(res, HTTP_STATUS.OK, 'Board fetched.', { board });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/boards
 */
const createBoard = async (req, res, next) => {
  try {
    const { name, description, background } = req.body;

    const board = await Board.create({
      name,
      description,
      background,
      owner: req.user._id,
      members: [],
    });

    // Create default lists
    const defaultLists = DEFAULT_LISTS.map((listName, index) => ({
      name: listName,
      board: board._id,
      position: index,
    }));
    await List.insertMany(defaultLists);

    await logActivity({
      type: ACTIVITY_TYPES.BOARD_CREATED,
      actor: req.user._id,
      board: board._id,
      description: `${req.user.name} created the board "${board.name}"`,
    });

    const populated = await Board.findById(board._id)
      .populate('owner', 'name email avatar');

    return sendSuccess(res, HTTP_STATUS.CREATED, 'Board created.', { board: populated });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/boards/:id
 */
const updateBoard = async (req, res, next) => {
  try {
    const { name, description, background } = req.body;
    const board = req.board; // set by requireBoardAdmin middleware

    if (name) board.name = name;
    if (description !== undefined) board.description = description;
    if (background) board.background = background;

    await board.save();

    return sendSuccess(res, HTTP_STATUS.OK, 'Board updated.', { board });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/boards/:id
 * Admin only
 */
const deleteBoard = async (req, res, next) => {
  try {
    const board = req.board;
    board.isArchived = true;
    await board.save();

    return sendSuccess(res, HTTP_STATUS.OK, 'Board archived successfully.');
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/boards/:boardId/members
 * Add a member to board (admin only)
 */
const addMember = async (req, res, next) => {
  try {
    const { email, role = ROLES.MEMBER } = req.body;
    const board = req.board;

    const userToAdd = await User.findOne({ email });
    if (!userToAdd) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'User not found with that email.');
    }

    const alreadyMember =
      board.owner.toString() === userToAdd._id.toString() ||
      board.members.some((m) => m.user.toString() === userToAdd._id.toString());

    if (alreadyMember) {
      return sendError(res, HTTP_STATUS.CONFLICT, 'User is already a member of this board.');
    }

    board.members.push({ user: userToAdd._id, role });
    await board.save();

    await logActivity({
      type: ACTIVITY_TYPES.MEMBER_ADDED,
      actor: req.user._id,
      board: board._id,
      description: `${req.user.name} added ${userToAdd.name} to the board`,
      meta: { addedUser: userToAdd._id },
    });

    return sendSuccess(res, HTTP_STATUS.OK, 'Member added to board.', {
      member: { user: userToAdd, role },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/boards/:boardId/members/:userId
 * Remove a member (admin only)
 */
const removeMember = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const board = req.board;

    if (board.owner.toString() === userId) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Cannot remove the board owner.');
    }

    const memberIndex = board.members.findIndex((m) => m.user.toString() === userId);
    if (memberIndex === -1) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'Member not found on this board.');
    }

    board.members.splice(memberIndex, 1);
    await board.save();

    await logActivity({
      type: ACTIVITY_TYPES.MEMBER_REMOVED,
      actor: req.user._id,
      board: board._id,
      description: `${req.user.name} removed a member from the board`,
    });

    return sendSuccess(res, HTTP_STATUS.OK, 'Member removed from board.');
  } catch (error) {
    next(error);
  }
};

module.exports = { getBoards, getBoardById, createBoard, updateBoard, deleteBoard, addMember, removeMember };
