const { Server } = require('socket.io');
const authService = require('../services/authService');
const User = require('../models/User');

async function getOnlineAgentIds() {
  const users = await User.find({ role: 'AGENT', isOnline: true })
    .select('_id')
    .lean();
  return users.map((u) => u._id.toString());
}

function initSocket(server) {
  const io = new Server(server, {
    cors: { origin: '*' },
  });

  io.use((socket, next) => {
    const token =
      socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }
    try {
      const decoded = authService.verifyToken(token);
      socket.user = {
        id: decoded.userId,
        role: decoded.role,
      };
      next();
    } catch (err) {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user.id;
    socket.join(`user:${userId}`);

    if (socket.user.role === 'AGENT') {
      User.findByIdAndUpdate(userId, { $set: { isOnline: true } }).catch(() => {});
    }

    socket.on('disconnect', () => {
      if (socket.user.role === 'AGENT') {
        User.findByIdAndUpdate(userId, { $set: { isOnline: false } }).catch(() => {});
      }
    });
  });

  return { io, getOnlineAgentIds };
}

module.exports = { initSocket, getOnlineAgentIds };
