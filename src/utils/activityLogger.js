const ActivityLog = require('../models/ActivityLog');

/**
 * Records an activity event to the log
 */
const logActivity = async ({ type, actor, board, task = null, meta = {}, description }) => {
  try {
    await ActivityLog.create({ type, actor, board, task, meta, description });
  } catch (err) {
    // Non-critical — log to console but don't crash request
    console.error('Activity log error:', err.message);
  }
};

module.exports = { logActivity };
