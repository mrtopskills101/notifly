import Database from 'better-sqlite3';

const db = new Database('notifications.db');

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    last_seen DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL, -- 'broadcast' or 'targeted'
    target_user_id INTEGER, -- NULL for broadcast
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    read BOOLEAN DEFAULT 0
  );
`);

export const createUser = (username: string) => {
  const stmt = db.prepare('INSERT OR IGNORE INTO users (username) VALUES (?)');
  stmt.run(username);
  return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
};

export const getUsers = () => {
  return db.prepare('SELECT * FROM users ORDER BY last_seen DESC').all();
};

export const createNotification = (title: string, message: string, type: 'broadcast' | 'targeted', targetUserId?: number) => {
  const stmt = db.prepare('INSERT INTO notifications (title, message, type, target_user_id) VALUES (?, ?, ?, ?)');
  const result = stmt.run(title, message, type, targetUserId || null);
  return { id: result.lastInsertRowid, title, message, type, target_user_id: targetUserId, created_at: new Date().toISOString(), read: 0 };
};

export const getNotificationsForUser = (userId: number) => {
  // Get broadcasts and targeted notifications for this user
  return db.prepare(`
    SELECT * FROM notifications 
    WHERE type = 'broadcast' 
    OR (type = 'targeted' AND target_user_id = ?)
    ORDER BY created_at DESC
  `).all(userId);
};

export const getAllNotifications = () => {
  return db.prepare('SELECT * FROM notifications ORDER BY created_at DESC').all();
};
