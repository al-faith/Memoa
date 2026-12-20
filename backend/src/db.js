import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function createDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      initials TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      sync_revision INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS folders (
      id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT 'sage',
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      folder TEXT NOT NULL DEFAULT 'Pribadi',
      time TEXT NOT NULL DEFAULT '09.00',
      priority TEXT NOT NULL DEFAULT 'medium',
      completed INTEGER NOT NULL DEFAULT 0,
      due_date TEXT,
      notes TEXT NOT NULL DEFAULT '',
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS memos (
      id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL DEFAULT '',
      folder TEXT NOT NULL DEFAULT 'Pribadi',
      created_at TEXT NOT NULL DEFAULT 'Baru saja',
      updated_at INTEGER NOT NULL,
      tags_json TEXT NOT NULL DEFAULT '[]',
      pinned INTEGER NOT NULL DEFAULT 0,
      favorite INTEGER NOT NULL DEFAULT 0,
      archived INTEGER NOT NULL DEFAULT 0,
      color TEXT NOT NULL DEFAULT 'sage',
      editor_mode TEXT NOT NULL DEFAULT 'document',
      checklist_json TEXT NOT NULL DEFAULT '[]',
      blocks_json TEXT NOT NULL DEFAULT '[]',
      reminder TEXT,
      PRIMARY KEY (user_id, id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS media_files (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      filename TEXT NOT NULL UNIQUE,
      original_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  const userColumns = db.prepare('PRAGMA table_info(users)').all();
  if (!userColumns.some((column) => column.name === 'sync_revision')) {
    db.exec('ALTER TABLE users ADD COLUMN sync_revision INTEGER NOT NULL DEFAULT 0;');
  }

  return db;
}

export function getSyncRevision(db, userId) {
  const row = db.prepare('SELECT sync_revision FROM users WHERE id = ?').get(userId);
  return Number(row?.sync_revision ?? 0);
}

export function bumpSyncRevision(db, userId) {
  db.prepare('UPDATE users SET sync_revision = sync_revision + 1 WHERE id = ?').run(userId);
  return getSyncRevision(db, userId);
}

export function serializeTask(row) {
  return {
    id: row.id,
    title: row.title,
    folder: row.folder,
    time: row.time,
    priority: row.priority,
    completed: Boolean(row.completed),
    dueDate: row.due_date ?? null,
    notes: row.notes ?? '',
  };
}

export function serializeMemo(row) {
  let tags = [];
  let checklist = [];
  let blocks = [];
  try { tags = JSON.parse(row.tags_json || '[]'); } catch { tags = []; }
  try { checklist = JSON.parse(row.checklist_json || '[]'); } catch { checklist = []; }
  try { blocks = JSON.parse(row.blocks_json || '[]'); } catch { blocks = []; }
  return {
    id: row.id,
    title: row.title,
    excerpt: row.excerpt,
    folder: row.folder,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    tags,
    pinned: Boolean(row.pinned),
    favorite: Boolean(row.favorite),
    archived: Boolean(row.archived),
    color: row.color,
    editorMode: row.editor_mode || 'document',
    checklist,
    blocks,
    reminder: row.reminder ?? null,
  };
}

export function serializeFolder(row) {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
  };
}

export function seedDefaultFolders(db, userId) {
  const now = Date.now();
  const defaults = [
    { id: 'folder-private', name: 'Pribadi', color: 'sage' },
    { id: 'folder-ideas', name: 'Ide', color: 'peach' },
    { id: 'folder-stories', name: 'Cerita', color: 'lavender' },
  ];
  const stmt = db.prepare(
    'INSERT OR IGNORE INTO folders (id, user_id, name, color, updated_at) VALUES (?, ?, ?, ?, ?)',
  );
  for (const folder of defaults) {
    stmt.run(folder.id, userId, folder.name, folder.color, now);
  }
}
