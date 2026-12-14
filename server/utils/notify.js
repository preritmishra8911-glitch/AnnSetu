const Notification = require('../models/Notification');

let io = null;
exports.setIO = (instance) => (io = instance);

exports.notify = async (userId, type, message, link = '') => {
  const n = await Notification.create({ user: userId, type, message, link });
  if (io) io.to(`user:${userId}`).emit('notification', n);
  return n;
};

exports.notifyMany = (users, type, message, link) =>
  Promise.all(users.map((u) => exports.notify(u._id || u, type, message, link)));

// send an event to every connected client (used for live listing updates)
exports.broadcast = (event, payload) => io && io.emit(event, payload);
