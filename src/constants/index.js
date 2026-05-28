const ROLES = {
  ADMIN: 'admin',
  MEMBER: 'member',
};

const TASK_PRIORITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'urgent',
};

const ACTIVITY_TYPES = {
  TASK_CREATED: 'task_created',
  TASK_UPDATED: 'task_updated',
  TASK_MOVED: 'task_moved',
  TASK_DELETED: 'task_deleted',
  MEMBER_ADDED: 'member_added',
  MEMBER_REMOVED: 'member_removed',
  BOARD_CREATED: 'board_created',
  LIST_CREATED: 'list_created',
};

const DEFAULT_LISTS = ['To Do', 'In Progress', 'Done'];

const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE: 422,
  TOO_MANY_REQUESTS: 429,
  SERVER_ERROR: 500,
};

module.exports = { ROLES, TASK_PRIORITY, ACTIVITY_TYPES, DEFAULT_LISTS, HTTP_STATUS };
