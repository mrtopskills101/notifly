import express from "express";
import { createServer as createViteServer } from "vite";
import { WebSocketServer, WebSocket } from "ws";
import { createServer } from "http";
import * as db from "./src/db.ts";

async function startServer() {
  const app = express();
  const PORT = 3000;
  const httpServer = createServer(app);

  // WebSocket Server
  const wss = new WebSocketServer({ server: httpServer });

  // Map to store active connections: userId -> WebSocket
  const clients = new Map<number, WebSocket>();

  wss.on('connection', (ws, req) => {
    let userId: number | null = null;

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        if (data.type === 'register' && data.userId) {
          userId = data.userId;
          clients.set(userId!, ws);
          console.log(`User ${userId} connected`);
        }
      } catch (e) {
        console.error('Failed to parse WS message', e);
      }
    });

    ws.on('close', () => {
      if (userId) {
        clients.delete(userId);
        console.log(`User ${userId} disconnected`);
      }
    });
  });

  const broadcastToAll = (notification: any) => {
    const payload = JSON.stringify({ type: 'notification', data: notification });
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    });
  };

  const sendToUser = (targetUserId: number, notification: any) => {
    const client = clients.get(targetUserId);
    if (client && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({ type: 'notification', data: notification }));
    }
  };

  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/api/login", (req, res) => {
    const { username } = req.body;
    if (!username) return res.status(400).json({ error: "Username required" });
    const user = db.createUser(username);
    res.json(user);
  });

  app.get("/api/users", (req, res) => {
    const users = db.getUsers();
    res.json(users);
  });

  app.get("/api/notifications/all", (req, res) => {
    const notifications = db.getAllNotifications();
    res.json(notifications);
  });

  app.get("/api/notifications/:userId", (req, res) => {
    const userId = parseInt(req.params.userId);
    const notifications = db.getNotificationsForUser(userId);
    res.json(notifications);
  });

  app.post("/api/notifications/broadcast", (req, res) => {
    const { title, message } = req.body;
    if (!title || !message) return res.status(400).json({ error: "Title and message required" });
    
    const notification = db.createNotification(title, message, 'broadcast');
    broadcastToAll(notification);
    res.json(notification);
  });

  app.post("/api/notifications/send", (req, res) => {
    const { userId, title, message } = req.body;
    if (!userId || !title || !message) return res.status(400).json({ error: "User ID, title, and message required" });
    
    const notification = db.createNotification(title, message, 'targeted', userId);
    sendToUser(userId, notification);
    res.json(notification);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production static file serving would go here
    // app.use(express.static('dist'));
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
