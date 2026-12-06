const jwt = require('jsonwebtoken');
const Message = require('../models/Message');
const appEvents = require('../events/appEvents');
const { parseCookies } = require('../middleware/authMiddleware');

const attachChatSocket = (io) => {
  // Optionally decode JWT from handshake auth, authorization header, or cookie
  io.use((socket, next) => {
    try {
      let token = socket.handshake.auth?.token;
      if (!token && socket.handshake.headers?.authorization?.startsWith('Bearer ')) {
        token = socket.handshake.headers.authorization.slice(7).trim();
      }
      if (!token && socket.handshake.headers?.cookie) {
        token = parseCookies(socket.handshake.headers.cookie).token;
      }

      if (token) {
        const secret = process.env.JWT_SECRET || 'dev_jwt_secret_change_me';
        socket.user = jwt.verify(token, secret);
      }
    } catch {
      // Allow unauthenticated demo chat clients unless strict auth is enforced,
      // while tagging verified JWT users automatically.
    }
    return next();
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    socket.on('joinRoom', async (payload) => {
      const room = typeof payload === 'string' ? payload.trim() : String(payload?.room || 'general').trim();
      const username =
        (typeof payload === 'object' && payload?.username) ||
        socket.user?.username ||
        socket.id;

      if (!room) return;

      socket.join(room);
      socket.data.room = room;
      socket.data.username = username;

      console.log(`${socket.id} joined room ${room}`);

      try {
        const history = await Message.find({ room }).sort({ createdAt: -1 }).limit(25).lean();
        socket.emit('roomHistory', history.reverse());
      } catch {
        // Ignore history lookup failures if DB is temporarily unavailable
      }

      socket.to(room).emit('systemMessage', {
        room,
        text: `${username} joined room ${room}`,
        timestamp: new Date().toISOString(),
      });
    });

    const handleMessage = async (payload = {}) => {
      const room = String(payload.room || socket.data.room || 'general').trim();
      const username = String(payload.username || socket.user?.username || socket.data.username || 'Anonymous').trim();
      const text = String(payload.message || payload.text || '').trim();

      if (!room || !text) return;

      let saved = null;
      try {
        saved = await Message.create({
          room,
          username,
          userId: socket.user?.id || null,
          text,
        });
      } catch {
        // Still broadcast message even if persistence fails
      }

      const outgoing = {
        id: saved?._id?.toString() || null,
        room,
        username,
        message: text,
        timestamp: saved?.createdAt || new Date().toISOString(),
      };

      appEvents.emit('chat:message', { room, username, message: text });
      io.to(room).emit('chatMessage', outgoing);
    };

    socket.on('chatMessage', handleMessage);
    socket.on('sendMessage', handleMessage);

    socket.on('leaveRoom', (roomName) => {
      const room = String(roomName || socket.data.room || '').trim();
      if (!room) return;
      socket.leave(room);
      console.log(`${socket.id} left room ${room}`);
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);
    });
  });
};

module.exports = attachChatSocket;
