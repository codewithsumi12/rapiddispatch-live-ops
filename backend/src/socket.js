const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io = null;

// Origins allowed to talk to the API and the socket server.
// FRONTEND_URL is the deployed frontend; localhost is for development.
function getAllowedOrigins() {
  const origins = ['http://localhost:5173', 'http://localhost:3000'];
  if (process.env.FRONTEND_URL) {
    origins.push(process.env.FRONTEND_URL);
  }
  return origins;
}

function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: getAllowedOrigins(),
      methods: ['GET', 'POST', 'PATCH'],
    },
  });

  // Only logged in dispatchers can open a socket connection
  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) {
      return next(new Error('No token, authorization denied'));
    }
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.userId;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log('Dispatcher connected:', socket.id);
    socket.on('disconnect', () => {
      console.log('Dispatcher disconnected:', socket.id);
    });
  });

  return io;
}

// Send an event to every connected dispatcher dashboard
function emitToAll(event, data) {
  if (io) {
    io.emit(event, data);
  }
}

module.exports = { initSocket, emitToAll, getAllowedOrigins };
