const { Server } = require('socket.io');

let io;

module.exports = {
  init: (httpServer) => {
    io = new Server(httpServer, {
      cors: {
        origin: ['http://localhost:5500', 'http://127.0.0.1:5500', 'http://localhost:3001'],
        methods: ['GET', 'POST'],
        credentials: true
      }
    });

    io.on('connection', (socket) => {
      console.log('🔌 Client connected:', socket.id);

      // Clients can join specific platform rooms to get targeted updates
      socket.on('join_platform', (platformId) => {
        socket.join(`platform_${platformId}`);
        console.log(`Socket ${socket.id} joined room platform_${platformId}`);
      });

      socket.on('leave_platform', (platformId) => {
        socket.leave(`platform_${platformId}`);
        console.log(`Socket ${socket.id} left room platform_${platformId}`);
      });

      socket.on('disconnect', () => {
        console.log('🔌 Client disconnected:', socket.id);
      });
    });

    return io;
  },
  
  getIO: () => {
    if (!io) {
      throw new Error('Socket.io not initialized!');
    }
    return io;
  }
};
