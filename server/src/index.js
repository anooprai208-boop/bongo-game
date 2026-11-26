import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { RoomManager } from './roomManager.js';
import { registerSocketHandlers } from './socketHandlers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createBongoServer({ clientDistPath } = {}) {
  const app = express();
  const allowedOrigin = process.env.CLIENT_ORIGIN || '*';

  app.use(
    cors({
      origin: allowedOrigin,
      methods: ['GET', 'POST']
    })
  );
  app.use(express.json());

  const roomManager = new RoomManager();

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'bongo-server',
      activeRooms: roomManager.rooms.size,
      timestamp: Date.now()
    });
  });

  // Serve built frontend in production if present
  const resolvedDist =
    clientDistPath || path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(resolvedDist)) {
    app.use(express.static(resolvedDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
        return next();
      }
      res.sendFile(path.join(resolvedDist, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigin,
      methods: ['GET', 'POST']
    },
    pingInterval: 10000,
    pingTimeout: 5000
  });

  registerSocketHandlers(io, roomManager);

  const cleanupInterval = setInterval(() => {
    roomManager.cleanupStaleRooms();
  }, 30000);

  return {
    app,
    httpServer,
    io,
    roomManager,
    close: () => {
      clearInterval(cleanupInterval);
      for (const code of [...roomManager.rooms.keys()]) {
        roomManager.destroyRoom(code);
      }
      return new Promise((resolve) => {
        io.close(() => resolve());
      });
    }
  };
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isMainModule) {
  const PORT = Number(process.env.PORT) || 3001;
  const { httpServer } = createBongoServer();
  httpServer.listen(PORT, () => {
    console.log(`BONGO multiplayer server listening on http://localhost:${PORT}`);
  });
}

