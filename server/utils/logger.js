const ActivityLog = require('../models/ActivityLog');

module.exports = (user, action, meta) =>
  ActivityLog.create({ user, action, meta }).catch((e) => console.error('log failed', e.message));
