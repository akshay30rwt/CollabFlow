const ActivityLog = require('../models/ActivityLog');
const { sendSuccess, paginationMeta } = require('../utils/response');
const { HTTP_STATUS } = require('../constants');

/**
 * GET /api/boards/:boardId/activity
 */
const getBoardActivity = async (req, res, next) => {
  try {
    const { boardId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      ActivityLog.find({ board: boardId })
        .populate('actor', 'name email avatar')
        .populate('task', 'title')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      ActivityLog.countDocuments({ board: boardId }),
    ]);

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      'Activity log fetched.',
      { logs },
      paginationMeta(total, page, limit)
    );
  } catch (error) {
    next(error);
  }
};

module.exports = { getBoardActivity };
