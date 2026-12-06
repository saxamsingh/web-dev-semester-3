require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const connectDB = require('./config/db');
const attachChatSocket = require('./sockets/chatSocket');

const PORT = process.env.PORT || 5000;

const createServerInstance = () => {
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: '*' },
  });
  attachChatSocket(io);
  return { server, io };
};

if (require.main === module) {
  const startServer = async () => {
    try {
      await connectDB();
      const { server } = createServerInstance();
      server.listen(PORT, () => {
        console.log(`[server] listening on http://localhost:${PORT}`);
      });
    } catch (err) {
      console.error('[server] failed to start:', err.message);
      process.exit(1);
    }
  };
  startServer();
}

module.exports = { createServerInstance };
