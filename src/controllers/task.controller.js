const Task = require('../models/Task');
const List = require('../models/List');
const { sendSuccess, sendError, paginationMeta } = require('../utils/response');
const { logActivity } = require('../utils/activityLogger');
const { ACTIVITY_TYPES, HTTP_STATUS } = require('../constants');

/**
 * GET /api/boards/:boardId/tasks
 * Supports: pagination, filtering by list/assignee/priority, search, sorting
 */
const getTasks = async (req, res, next) => {
  try {
    const { boardId } = req.params;
    const {
      page = 1,
      limit = 20,
      list,
      assignee,
      priority,
      search,
      sortBy = 'position',
      sortOrder = 'asc',
    } = req.query;

    const skip = (page - 1) * limit;

    const query = { board: boardId, isArchived: false };
    if (list) query.list = list;
    if (assignee) query.assignees = assignee;
    if (priority) query.priority = priority;
    if (search) query.$text = { $search: search };

    const sortOptions = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    const [tasks, total] = await Promise.all([
      Task.find(query)
        .populate('assignees', 'name email avatar')
        .populate('createdBy', 'name email')
        .populate('list', 'name')
        .sort(sortOptions)
        .skip(skip)
        .limit(Number(limit)),
      Task.countDocuments(query),
    ]);

    return sendSuccess(res, HTTP_STATUS.OK, 'Tasks fetched.', { tasks }, paginationMeta(total, page, limit));
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/boards/:boardId/tasks/:taskId
 */
const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.taskId, board: req.params.boardId })
      .populate('assignees', 'name email avatar')
      .populate('createdBy', 'name email')
      .populate('list', 'name')
      .populate('board', 'name');

    if (!task) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'Task not found.');
    }

    return sendSuccess(res, HTTP_STATUS.OK, 'Task fetched.', { task });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/boards/:boardId/tasks
 */
const createTask = async (req, res, next) => {
  try {
    const { boardId } = req.params;
    const { title, description, list, priority, dueDate, labels, assignees } = req.body;

    const listExists = await List.findOne({ _id: list, board: boardId, isArchived: false });
    if (!listExists) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'List not found on this board.');
    }

    // Determine position
    const lastTask = await Task.findOne({ list, board: boardId }).sort({ position: -1 });
    const position = lastTask ? lastTask.position + 1 : 0;

    const task = await Task.create({
      title,
      description,
      list,
      board: boardId,
      priority,
      dueDate,
      labels,
      assignees,
      position,
      createdBy: req.user._id,
    });

    await logActivity({
      type: ACTIVITY_TYPES.TASK_CREATED,
      actor: req.user._id,
      board: boardId,
      task: task._id,
      description: `${req.user.name} created task "${title}"`,
      meta: { list },
    });

    const populated = await Task.findById(task._id)
      .populate('assignees', 'name email avatar')
      .populate('createdBy', 'name email')
      .populate('list', 'name');

    return sendSuccess(res, HTTP_STATUS.CREATED, 'Task created.', { task: populated });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/boards/:boardId/tasks/:taskId
 */
const updateTask = async (req, res, next) => {
  try {
    const { taskId, boardId } = req.params;
    const { title, description, priority, dueDate, labels, assignees } = req.body;

    const task = await Task.findOne({ _id: taskId, board: boardId });
    if (!task) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'Task not found.');
    }

    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (priority !== undefined) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (labels !== undefined) task.labels = labels;
    if (assignees !== undefined) task.assignees = assignees;

    await task.save();

    await logActivity({
      type: ACTIVITY_TYPES.TASK_UPDATED,
      actor: req.user._id,
      board: boardId,
      task: task._id,
      description: `${req.user.name} updated task "${task.title}"`,
    });

    const populated = await Task.findById(task._id)
      .populate('assignees', 'name email avatar')
      .populate('createdBy', 'name email')
      .populate('list', 'name');

    return sendSuccess(res, HTTP_STATUS.OK, 'Task updated.', { task: populated });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/boards/:boardId/tasks/:taskId/move
 * Move task to a different list (or reposition within same list)
 */
const moveTask = async (req, res, next) => {
  try {
    const { taskId, boardId } = req.params;
    const { listId, position } = req.body;

    const task = await Task.findOne({ _id: taskId, board: boardId });
    if (!task) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'Task not found.');
    }

    const targetList = await List.findOne({ _id: listId, board: boardId, isArchived: false });
    if (!targetList) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'Target list not found.');
    }

    const previousList = task.list.toString();
    task.list = listId;
    if (position !== undefined) task.position = position;
    await task.save();

    await logActivity({
      type: ACTIVITY_TYPES.TASK_MOVED,
      actor: req.user._id,
      board: boardId,
      task: task._id,
      description: `${req.user.name} moved task "${task.title}" to "${targetList.name}"`,
      meta: { fromList: previousList, toList: listId },
    });

    return sendSuccess(res, HTTP_STATUS.OK, 'Task moved.', { task });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/boards/:boardId/tasks/:taskId
 */
const deleteTask = async (req, res, next) => {
  try {
    const { taskId, boardId } = req.params;

    const task = await Task.findOne({ _id: taskId, board: boardId });
    if (!task) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'Task not found.');
    }

    task.isArchived = true;
    await task.save();

    await logActivity({
      type: ACTIVITY_TYPES.TASK_DELETED,
      actor: req.user._id,
      board: boardId,
      task: task._id,
      description: `${req.user.name} deleted task "${task.title}"`,
    });

    return sendSuccess(res, HTTP_STATUS.OK, 'Task deleted.');
  } catch (error) {
    next(error);
  }
};

module.exports = { getTasks, getTaskById, createTask, updateTask, moveTask, deleteTask };
