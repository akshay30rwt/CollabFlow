const List = require('../models/List');
const Board = require('../models/Board');
const { sendSuccess, sendError } = require('../utils/response');
const { logActivity } = require('../utils/activityLogger');
const { ACTIVITY_TYPES, HTTP_STATUS } = require('../constants');

/**
 * GET /api/boards/:boardId/lists
 */
const getLists = async (req, res, next) => {
  try {
    const { boardId } = req.params;

    const lists = await List.find({ board: boardId, isArchived: false })
      .sort({ position: 1 });

    return sendSuccess(res, HTTP_STATUS.OK, 'Lists fetched.', { lists });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/boards/:boardId/lists
 */
const createList = async (req, res, next) => {
  try {
    const { boardId } = req.params;
    const { name } = req.body;

    // Determine next position
    const lastList = await List.findOne({ board: boardId }).sort({ position: -1 });
    const position = lastList ? lastList.position + 1 : 0;

    const list = await List.create({ name, board: boardId, position });

    await logActivity({
      type: ACTIVITY_TYPES.LIST_CREATED,
      actor: req.user._id,
      board: boardId,
      description: `${req.user.name} created list "${name}"`,
    });

    return sendSuccess(res, HTTP_STATUS.CREATED, 'List created.', { list });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/boards/:boardId/lists/:listId
 */
const updateList = async (req, res, next) => {
  try {
    const { listId, boardId } = req.params;
    const { name, position } = req.body;

    const list = await List.findOne({ _id: listId, board: boardId });
    if (!list) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'List not found.');
    }

    if (name) list.name = name;
    if (position !== undefined) list.position = position;

    await list.save();

    return sendSuccess(res, HTTP_STATUS.OK, 'List updated.', { list });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/boards/:boardId/lists/:listId
 */
const deleteList = async (req, res, next) => {
  try {
    const { listId, boardId } = req.params;

    const list = await List.findOne({ _id: listId, board: boardId });
    if (!list) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'List not found.');
    }

    list.isArchived = true;
    await list.save();

    return sendSuccess(res, HTTP_STATUS.OK, 'List archived.');
  } catch (error) {
    next(error);
  }
};

module.exports = { getLists, createList, updateList, deleteList };
