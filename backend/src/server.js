import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  hashPassword,
  resolveJwtSecret,
  signToken,
  verifyPasswordTimingSafe,
  verifyToken,
} from './auth.js';
import {
  bumpSyncRevision,
  createDatabase,
  getSyncRevision,
  seedDefaultFolders,
  serializeFolder,
  serializeMemo,
  serializeTask,
} from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DATA_DIR = path.resolve(__dirname, '../data');
const MAX_JSON_BYTES = 10 * 1024 * 1024; // 10 MB for JSON payloads
const MAX_MEDIA_BYTES = 45 * 1024 * 1024; // 45 MB for photos/videos/audio
const MAX_MEDIA_JSON_BYTES = Math.ceil((MAX_MEDIA_BYTES * 4) / 3) + 4096;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SAFE_HOST_PATTERN = /^[a-zA-Z0-9.\-:[\]]+$/;

const ALLOWED_MIME_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/quicktime': '.mov',
  'video/webm': '.webm',
  'audio/mpeg': '.mp3',
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
  'audio/wav': '.wav',
  'audio/aac': '.aac',
  'audio/ogg': '.ogg',
  'audio/webm': '.webm',
};

const EXT_TO_MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.aac': 'audio/aac',
  '.ogg': 'audio/ogg',
};

function matchesSignature(mimeType, buffer) {
  if (!buffer || buffer.length < 2) return false;
  const startsWith = (bytes, offset = 0) => bytes.every((b, i) => buffer[offset + i] === b);
  const ascii = (text, offset = 0) => buffer.subarray(offset, offset + text.length).toString('latin1') === text;
  switch (mimeType) {
    case 'image/jpeg':
    case 'image/jpg':
      return startsWith([0xff, 0xd8, 0xff]);
    case 'image/png':
      return startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'image/webp':
      return ascii('RIFF') && ascii('WEBP', 8);
    case 'image/gif':
      return ascii('GIF87a') || ascii('GIF89a');
    case 'video/mp4':
    case 'video/quicktime':
    case 'audio/mp4':
    case 'audio/x-m4a':
      return ascii('ftyp', 4);
    case 'video/webm':
    case 'audio/webm':
      return startsWith([0x1a, 0x45, 0xdf, 0xa3]);
    case 'audio/mpeg':
      return ascii('ID3') || (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0);
    case 'audio/wav':
      return ascii('RIFF') && ascii('WAVE', 8);
    case 'audio/aac':
      return buffer[0] === 0xff && (buffer[1] & 0xf6) === 0xf0;
    case 'audio/ogg':
      return ascii('OggS');
    default:
      return false;
  }
}

function readRawBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let exceeded = false;
    req.on('data', (chunk) => {
      if (exceeded) return;
      total += chunk.length;
      if (total > maxBytes) {
        exceeded = true;
        chunks.length = 0;
        reject(Object.assign(new Error('Payload terlalu besar'), { status: 413 }));
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!exceeded) resolve(Buffer.concat(chunks));
    });
    req.on('error', (error) => {
      if (!exceeded) reject(error);
    });
  });
}

async function readJsonBody(req, maxBytes = MAX_JSON_BYTES) {
  const raw = await readRawBody(req, maxBytes);
  if (!raw.length) return {};
  try {
    const parsed = JSON.parse(raw.toString('utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('not an object');
    }
    return parsed;
  } catch {
    throw Object.assign(new Error('Format JSON tidak valid'), { status: 400 });
  }
}

function initialsOf(name) {
  const clean = String(name || 'M').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase() || 'M';
}

function getBaseUrl(req) {
  const configured = String(process.env.MEMOA_PUBLIC_URL || '').trim();
  if (configured) return configured.replace(/\/+$/, '');
  const proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
  const rawHost = String(req.headers.host || '');
  const host = SAFE_HOST_PATTERN.test(rawHost) ? rawHost : 'localhost:4000';
  return `${proto}://${host}`;
}

function parseRange(rangeHeader, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(String(rangeHeader || '').trim());
  if (!match) return { invalid: true };
  const [, startStr, endStr] = match;
  if (!startStr && !endStr) return { invalid: true };
  if (!startStr) {
    const suffix = Number.parseInt(endStr, 10);
    if (!Number.isFinite(suffix) || suffix <= 0) return { invalid: true };
    const start = Math.max(size - suffix, 0);
    return { start, end: size - 1 };
  }
  const start = Number.parseInt(startStr, 10);
  const end = endStr ? Math.min(Number.parseInt(endStr, 10), size - 1) : size - 1;
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) {
    return { invalid: true };
  }
  return { start, end };
}

function createRateLimiter() {
  const buckets = new Map();
  return {
    check(key, { windowMs, maxAttempts }) {
      const now = Date.now();
      if (buckets.size > 2000) {
        for (const [bucketKey, bucket] of buckets) {
          if (bucket.resetAt <= now) buckets.delete(bucketKey);
        }
      }
      let bucket = buckets.get(key);
      if (!bucket || bucket.resetAt <= now) {
        bucket = { count: 0, resetAt: now + windowMs };
        buckets.set(key, bucket);
      }
      bucket.count += 1;
      if (bucket.count > maxAttempts) {
        return {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
        };
      }
      return { allowed: true };
    },
  };
}

export function createMemoaServer({
  dataDir = DEFAULT_DATA_DIR,
  dbPath,
  corsOrigin = process.env.MEMOA_CORS_ORIGIN || '*',
  authRateLimit = { windowMs: 15 * 60 * 1000, maxAttempts: 30 },
} = {}) {
  const resolvedDbPath = dbPath ?? path.join(dataDir, 'memoa.db');
  const uploadsDir = path.join(dataDir, 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });

  const db = createDatabase(resolvedDbPath);
  const jwtSecret = resolveJwtSecret(dataDir);
  const rateLimiter = createRateLimiter();

  function corsHeaders(req) {
    const origin = req.headers.origin;
    if (!corsOrigin || corsOrigin === '*') {
      return { 'Access-Control-Allow-Origin': '*' };
    }
    const allowed = String(corsOrigin)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    if (origin && allowed.includes(origin)) {
      return { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' };
    }
    return { Vary: 'Origin' };
  }

  function sendJson(req, res, status, data, extraHeaders = {}) {
    if (res.writableEnded || res.destroyed) return;
    const payload = JSON.stringify(data);
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': Buffer.byteLength(payload),
      ...corsHeaders(req),
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Filename',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      ...extraHeaders,
    });
    res.end(payload);
  }

  function getAuthUser(req, url) {
    const header = req.headers.authorization || '';
    let token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token && url) token = url.searchParams.get('token') || '';
    const decoded = verifyToken(token, jwtSecret);
    if (!decoded?.sub) return null;
    const row = db
      .prepare('SELECT id, name, email, initials, created_at, updated_at FROM users WHERE id = ?')
      .get(decoded.sub);
    return row || null;
  }

  function getUserSnapshot(user) {
    const folders = db
      .prepare('SELECT id, name, color FROM folders WHERE user_id = ? ORDER BY updated_at ASC')
      .all(user.id)
      .map(serializeFolder);
    const tasks = db
      .prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY updated_at DESC')
      .all(user.id)
      .map(serializeTask);
    const memos = db
      .prepare('SELECT * FROM memos WHERE user_id = ? ORDER BY updated_at DESC')
      .all(user.id)
      .map(serializeMemo);
    return {
      profile: { name: user.name, email: user.email, initials: user.initials },
      folders,
      tasks,
      memos,
      revision: getSyncRevision(db, user.id),
      syncedAt: Date.now(),
    };
  }

  function upsertTask(userId, task) {
    const id = String(task.id || crypto.randomUUID());
    const now = Date.now();
    db.prepare(`
      INSERT INTO tasks (id, user_id, title, folder, time, priority, completed, due_date, notes, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, id) DO UPDATE SET
        title = excluded.title,
        folder = excluded.folder,
        time = excluded.time,
        priority = excluded.priority,
        completed = excluded.completed,
        due_date = excluded.due_date,
        notes = excluded.notes,
        updated_at = excluded.updated_at
    `).run(
      id,
      userId,
      String(task.title || '').trim() || 'Tugas baru',
      String(task.folder || 'Pribadi').trim() || 'Pribadi',
      String(task.time || '09.00'),
      ['high', 'medium', 'low'].includes(task.priority) ? task.priority : 'medium',
      task.completed ? 1 : 0,
      task.dueDate || null,
      String(task.notes || ''),
      now,
    );
    return serializeTask(db.prepare('SELECT * FROM tasks WHERE user_id = ? AND id = ?').get(userId, id));
  }

  function upsertMemo(userId, memo) {
    const id = String(memo.id || crypto.randomUUID());
    const now = typeof memo.updatedAt === 'number' && Number.isFinite(memo.updatedAt) ? memo.updatedAt : Date.now();
    db.prepare(`
      INSERT INTO memos (
        id, user_id, title, excerpt, folder, created_at, updated_at,
        tags_json, pinned, favorite, archived, color, editor_mode,
        checklist_json, blocks_json, reminder
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, id) DO UPDATE SET
        title = excluded.title,
        excerpt = excluded.excerpt,
        folder = excluded.folder,
        created_at = excluded.created_at,
        updated_at = excluded.updated_at,
        tags_json = excluded.tags_json,
        pinned = excluded.pinned,
        favorite = excluded.favorite,
        archived = excluded.archived,
        color = excluded.color,
        editor_mode = excluded.editor_mode,
        checklist_json = excluded.checklist_json,
        blocks_json = excluded.blocks_json,
        reminder = excluded.reminder
    `).run(
      id,
      userId,
      String(memo.title || '').trim() || 'Tanpa judul',
      String(memo.excerpt || ''),
      String(memo.folder || 'Pribadi').trim() || 'Pribadi',
      String(memo.createdAt || 'Baru saja'),
      now,
      JSON.stringify(Array.isArray(memo.tags) ? memo.tags : []),
      memo.pinned ? 1 : 0,
      memo.favorite ? 1 : 0,
      memo.archived ? 1 : 0,
      String(memo.color || 'sage'),
      memo.editorMode === 'canvas' ? 'canvas' : 'document',
      JSON.stringify(Array.isArray(memo.checklist) ? memo.checklist : []),
      JSON.stringify(Array.isArray(memo.blocks) ? memo.blocks : []),
      memo.reminder ?? null,
    );
    return serializeMemo(db.prepare('SELECT * FROM memos WHERE user_id = ? AND id = ?').get(userId, id));
  }

  function upsertFolder(userId, folder) {
    const id = String(folder.id || crypto.randomUUID());
    const now = Date.now();
    db.prepare(`
      INSERT INTO folders (id, user_id, name, color, updated_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(user_id, id) DO UPDATE SET
        name = excluded.name,
        color = excluded.color,
        updated_at = excluded.updated_at
    `).run(id, userId, String(folder.name || 'Pribadi').trim() || 'Pribadi', String(folder.color || 'sage'), now);
    return serializeFolder(db.prepare('SELECT id, name, color FROM folders WHERE user_id = ? AND id = ?').get(userId, id));
  }

  function sweepOrphanMedia(userId) {
    const cutoff = Date.now() - 60 * 60 * 1000;
    const candidates = db
      .prepare('SELECT filename FROM media_files WHERE user_id = ? AND created_at < ?')
      .all(userId, cutoff);
    if (!candidates.length) return;
    const memoText = db
      .prepare('SELECT blocks_json FROM memos WHERE user_id = ?')
      .all(userId)
      .map((row) => row.blocks_json || '')
      .join('\n');
    for (const candidate of candidates) {
      if (memoText.includes(candidate.filename)) continue;
      db.prepare('DELETE FROM media_files WHERE user_id = ? AND filename = ?').run(userId, candidate.filename);
      try {
        fs.unlinkSync(path.join(uploadsDir, candidate.filename));
      } catch {
        // File already gone; nothing to clean up.
      }
    }
  }

  function streamFile(res, filePath, options, onError) {
    const stream = fs.createReadStream(filePath, options);
    stream.on('error', onError);
    res.on('close', () => stream.destroy());
    stream.pipe(res);
  }

  function handleAuthRateLimit(req, res, keySuffix) {
    if (!authRateLimit) return true;
    const key = `${keySuffix}:${req.socket.remoteAddress || 'unknown'}`;
    const result = rateLimiter.check(key, authRateLimit);
    if (result.allowed) return true;
    sendJson(
      req,
      res,
      429,
      { error: 'Terlalu banyak percobaan. Coba lagi nanti.' },
      { 'Retry-After': String(result.retryAfterSeconds) },
    );
    return false;
  }

  const server = http.createServer(async (req, res) => {
    try {
      if (req.method === 'OPTIONS') {
        res.writeHead(204, {
          ...corsHeaders(req),
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Filename',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
        });
        res.end();
        return;
      }

      const url = new URL(req.url || '/', getBaseUrl(req));
      const pathname = url.pathname;

      // Health check
      if (req.method === 'GET' && pathname === '/api/health') {
        return sendJson(req, res, 200, { ok: true, service: 'memoa-backend', version: '1.0.0', timestamp: Date.now() });
      }

      // Authenticated media streaming with HTTP Range support (photos, videos, audio)
      if (req.method === 'GET' && pathname.startsWith('/api/media/')) {
        const mediaUser = getAuthUser(req, url);
        if (!mediaUser) {
          return sendJson(req, res, 401, { error: 'Sesi tidak valid atau sudah berakhir. Silakan masuk ulang.' });
        }
        const requested = decodeURIComponent(pathname.slice('/api/media/'.length));
        const safeName = path.basename(requested);
        if (!safeName || !/^[A-Za-z0-9._-]+$/.test(safeName)) {
          return sendJson(req, res, 404, { error: 'Media tidak ditemukan' });
        }
        const mediaRow = db
          .prepare('SELECT * FROM media_files WHERE filename = ? AND user_id = ?')
          .get(safeName, mediaUser.id);
        if (!mediaRow) {
          return sendJson(req, res, 404, { error: 'Media tidak ditemukan' });
        }
        const filePath = path.join(uploadsDir, safeName);
        if (!fs.existsSync(filePath)) {
          return sendJson(req, res, 404, { error: 'Media tidak ditemukan' });
        }
        const stat = fs.statSync(filePath);
        const ext = path.extname(safeName).toLowerCase();
        const contentType = mediaRow.mime_type || EXT_TO_MIME[ext] || 'application/octet-stream';
        const baseHeaders = {
          ...corsHeaders(req),
          'Content-Type': contentType,
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'private, max-age=31536000, immutable',
        };
        const range = req.headers.range;
        if (range) {
          const parsed = parseRange(range, stat.size);
          if (parsed.invalid) {
            res.writeHead(416, { ...baseHeaders, 'Content-Range': `bytes */${stat.size}` });
            res.end();
            return;
          }
          res.writeHead(206, {
            ...baseHeaders,
            'Content-Range': `bytes ${parsed.start}-${parsed.end}/${stat.size}`,
            'Content-Length': parsed.end - parsed.start + 1,
          });
          streamFile(res, filePath, { start: parsed.start, end: parsed.end }, () => res.destroy());
          return;
        }
        res.writeHead(200, { ...baseHeaders, 'Content-Length': stat.size });
        streamFile(res, filePath, undefined, () => res.destroy());
        return;
      }

      // Auth: Register
      if (req.method === 'POST' && pathname === '/api/auth/register') {
        if (!handleAuthRateLimit(req, res, 'register')) return;
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        if (!name || name.length > 80 || !EMAIL_PATTERN.test(email) || email.length > 254 || password.length < 6 || password.length > 200) {
          return sendJson(req, res, 400, { error: 'Isi nama, email valid, dan kata sandi minimal 6 karakter.' });
        }
        const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
        if (existing) {
          return sendJson(req, res, 409, { error: 'Email ini sudah terdaftar. Silakan masuk.' });
        }
        const id = crypto.randomUUID();
        const now = Date.now();
        const initials = initialsOf(name);
        const passwordHash = await hashPassword(password);
        try {
          db.prepare(
            'INSERT INTO users (id, name, email, initials, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          ).run(id, name, email, initials, passwordHash, now, now);
        } catch (error) {
          if (String(error?.message || '').includes('UNIQUE')) {
            return sendJson(req, res, 409, { error: 'Email ini sudah terdaftar. Silakan masuk.' });
          }
          throw error;
        }
        seedDefaultFolders(db, id);
        const token = signToken({ sub: id, email }, jwtSecret);
        return sendJson(req, res, 201, { token, user: { id, name, email, initials } });
      }

      // Auth: Login
      if (req.method === 'POST' && pathname === '/api/auth/login') {
        if (!handleAuthRateLimit(req, res, 'login')) return;
        const body = await readJsonBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        if (!email || !password) {
          return sendJson(req, res, 400, { error: 'Email dan kata sandi wajib diisi.' });
        }
        const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
        const passwordOk = await verifyPasswordTimingSafe(password, user?.password_hash);
        if (!user || !passwordOk) {
          return sendJson(req, res, 401, { error: 'Email atau kata sandi tidak cocok.' });
        }
        const token = signToken({ sub: user.id, email: user.email }, jwtSecret);
        return sendJson(req, res, 200, {
          token,
          user: { id: user.id, name: user.name, email: user.email, initials: user.initials },
        });
      }

      // All endpoints below require JWT auth
      const user = getAuthUser(req, url);
      if (!user) {
        return sendJson(req, res, 401, { error: 'Sesi tidak valid atau sudah berakhir. Silakan masuk ulang.' });
      }

      if (req.method === 'GET' && pathname === '/api/auth/me') {
        return sendJson(req, res, 200, { user: { id: user.id, name: user.name, email: user.email, initials: user.initials } });
      }

      if (req.method === 'PATCH' && pathname === '/api/auth/profile') {
        const body = await readJsonBody(req);
        const nextName = String(body.name || user.name).trim() || user.name;
        const nextEmail = String(body.email || user.email).trim().toLowerCase() || user.email;
        if (!EMAIL_PATTERN.test(nextEmail) || nextEmail.length > 254) {
          return sendJson(req, res, 400, { error: 'Email tidak valid.' });
        }
        const nextInitials = String(
          body.initials || (body.name ? initialsOf(nextName) : user.initials),
        ).trim().slice(0, 2).toUpperCase() || user.initials;
        if (nextEmail !== user.email) {
          const conflict = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(nextEmail, user.id);
          if (conflict) return sendJson(req, res, 409, { error: 'Email sudah digunakan akun lain.' });
        }
        db.prepare('UPDATE users SET name = ?, email = ?, initials = ?, updated_at = ? WHERE id = ?')
          .run(nextName, nextEmail, nextInitials, Date.now(), user.id);
        return sendJson(req, res, 200, { user: { id: user.id, name: nextName, email: nextEmail, initials: nextInitials } });
      }

      // Full Sync
      if (req.method === 'GET' && pathname === '/api/sync') {
        return sendJson(req, res, 200, getUserSnapshot(user));
      }

      if (req.method === 'POST' && pathname === '/api/sync') {
        const body = await readJsonBody(req);
        const replace = body.replace === true;
        const hasPayload = ['folders', 'tasks', 'memos'].some((key) => Array.isArray(body[key]));
        if (replace && !hasPayload) {
          return sendJson(req, res, 400, { error: 'Data sinkronisasi tidak lengkap.' });
        }
        if (
          replace &&
          body.baseRevision !== undefined &&
          body.baseRevision !== null &&
          Number(body.baseRevision) !== getSyncRevision(db, user.id)
        ) {
          return sendJson(req, res, 409, {
            code: 'SYNC_CONFLICT',
            error: 'Data berubah di perangkat lain. Muat ulang untuk menyelaraskan.',
            ...getUserSnapshot(user),
          });
        }
        db.exec('BEGIN');
        try {
          if (body.profile && typeof body.profile === 'object') {
            const nextName = String(body.profile.name || user.name).trim() || user.name;
            const nextInitials = String(body.profile.initials || initialsOf(nextName)).trim().slice(0, 2).toUpperCase();
            db.prepare('UPDATE users SET name = ?, initials = ?, updated_at = ? WHERE id = ?')
              .run(nextName, nextInitials, Date.now(), user.id);
            user.name = nextName;
            user.initials = nextInitials;
          }
          if (replace) {
            db.prepare('DELETE FROM folders WHERE user_id = ?').run(user.id);
            db.prepare('DELETE FROM tasks WHERE user_id = ?').run(user.id);
            db.prepare('DELETE FROM memos WHERE user_id = ?').run(user.id);
          }
          if (Array.isArray(body.folders)) {
            for (const folder of body.folders) upsertFolder(user.id, folder);
          }
          if (Array.isArray(body.tasks)) {
            for (const task of body.tasks) upsertTask(user.id, task);
          }
          if (Array.isArray(body.memos)) {
            for (const memo of body.memos) upsertMemo(user.id, memo);
          }
          bumpSyncRevision(db, user.id);
          db.exec('COMMIT');
        } catch (error) {
          db.exec('ROLLBACK');
          throw error;
        }
        return sendJson(req, res, 200, getUserSnapshot(user));
      }

      // Tasks CRUD
      if (pathname === '/api/tasks' && req.method === 'GET') {
        const items = db.prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY updated_at DESC').all(user.id).map(serializeTask);
        return sendJson(req, res, 200, { tasks: items });
      }
      if (pathname === '/api/tasks' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const task = upsertTask(user.id, body);
        bumpSyncRevision(db, user.id);
        return sendJson(req, res, 201, { task });
      }
      if (pathname.startsWith('/api/tasks/')) {
        const id = decodeURIComponent(pathname.slice('/api/tasks/'.length));
        if (req.method === 'PUT' || req.method === 'PATCH') {
          const body = await readJsonBody(req);
          const task = upsertTask(user.id, { ...body, id });
          bumpSyncRevision(db, user.id);
          return sendJson(req, res, 200, { task });
        }
        if (req.method === 'DELETE') {
          db.prepare('DELETE FROM tasks WHERE user_id = ? AND id = ?').run(user.id, id);
          bumpSyncRevision(db, user.id);
          return sendJson(req, res, 200, { ok: true, id });
        }
      }

      // Memos CRUD
      if (pathname === '/api/memos' && req.method === 'GET') {
        const items = db.prepare('SELECT * FROM memos WHERE user_id = ? ORDER BY updated_at DESC').all(user.id).map(serializeMemo);
        return sendJson(req, res, 200, { memos: items });
      }
      if (pathname === '/api/memos' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const memo = upsertMemo(user.id, body);
        bumpSyncRevision(db, user.id);
        return sendJson(req, res, 201, { memo });
      }
      if (pathname.startsWith('/api/memos/')) {
        const id = decodeURIComponent(pathname.slice('/api/memos/'.length));
        if (req.method === 'PUT' || req.method === 'PATCH') {
          const body = await readJsonBody(req);
          const memo = upsertMemo(user.id, { ...body, id });
          bumpSyncRevision(db, user.id);
          return sendJson(req, res, 200, { memo });
        }
        if (req.method === 'DELETE') {
          db.prepare('DELETE FROM memos WHERE user_id = ? AND id = ?').run(user.id, id);
          bumpSyncRevision(db, user.id);
          sweepOrphanMedia(user.id);
          return sendJson(req, res, 200, { ok: true, id });
        }
      }

      // Folders CRUD
      if (pathname === '/api/folders' && req.method === 'GET') {
        const items = db.prepare('SELECT id, name, color FROM folders WHERE user_id = ? ORDER BY updated_at ASC').all(user.id).map(serializeFolder);
        return sendJson(req, res, 200, { folders: items });
      }
      if (pathname === '/api/folders' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const folder = upsertFolder(user.id, body);
        bumpSyncRevision(db, user.id);
        return sendJson(req, res, 201, { folder });
      }
      if (pathname.startsWith('/api/folders/')) {
        const id = decodeURIComponent(pathname.slice('/api/folders/'.length));
        if (req.method === 'PUT' || req.method === 'PATCH') {
          const body = await readJsonBody(req);
          const folder = upsertFolder(user.id, { ...body, id });
          bumpSyncRevision(db, user.id);
          return sendJson(req, res, 200, { folder });
        }
        if (req.method === 'DELETE') {
          db.prepare('DELETE FROM folders WHERE user_id = ? AND id = ?').run(user.id, id);
          bumpSyncRevision(db, user.id);
          return sendJson(req, res, 200, { ok: true, id });
        }
      }

      // Media delete (owner only)
      if (pathname.startsWith('/api/media/') && req.method === 'DELETE') {
        const safeName = path.basename(decodeURIComponent(pathname.slice('/api/media/'.length)));
        if (!safeName || !/^[A-Za-z0-9._-]+$/.test(safeName)) {
          return sendJson(req, res, 404, { error: 'Media tidak ditemukan' });
        }
        const row = db
          .prepare('SELECT filename FROM media_files WHERE filename = ? AND user_id = ?')
          .get(safeName, user.id);
        if (!row) {
          return sendJson(req, res, 404, { error: 'Media tidak ditemukan' });
        }
        db.prepare('DELETE FROM media_files WHERE filename = ? AND user_id = ?').run(safeName, user.id);
        try {
          fs.unlinkSync(path.join(uploadsDir, safeName));
        } catch {
          // File already removed.
        }
        return sendJson(req, res, 200, { ok: true, filename: safeName });
      }

      // Media upload (JSON base64 or raw binary)
      if (pathname === '/api/media/upload' && req.method === 'POST') {
        const contentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
        let buffer;
        let mimeType;
        let originalName = 'media';

        if (contentType === 'application/json') {
          const body = await readJsonBody(req, MAX_MEDIA_JSON_BYTES);
          mimeType = String(body.mimeType || 'image/jpeg').toLowerCase();
          originalName = String(body.filename || 'media');
          const b64 = String(body.base64 || '').replace(/^data:[^;]+;base64,/, '');
          if (!b64) return sendJson(req, res, 400, { error: 'Data media kosong.' });
          buffer = Buffer.from(b64, 'base64');
        } else {
          mimeType = contentType || 'application/octet-stream';
          const rawHeader = req.headers['x-filename'];
          if (rawHeader) {
            try {
              originalName = decodeURIComponent(String(rawHeader));
            } catch {
              originalName = String(rawHeader);
            }
          }
          buffer = await readRawBody(req, MAX_MEDIA_BYTES);
        }

        if (!buffer.length) {
          return sendJson(req, res, 400, { error: 'Data media kosong.' });
        }
        if (buffer.length > MAX_MEDIA_BYTES) {
          return sendJson(req, res, 413, { error: 'Ukuran media terlalu besar.' });
        }
        const ext = ALLOWED_MIME_EXT[mimeType];
        if (!ext) {
          return sendJson(req, res, 415, { error: 'Tipe media tidak didukung.' });
        }
        if (!matchesSignature(mimeType, buffer)) {
          return sendJson(req, res, 415, { error: 'Isi file tidak sesuai dengan tipe media.' });
        }

        const id = crypto.randomUUID();
        const storedFilename = `${id}${ext}`;
        const filePath = path.join(uploadsDir, storedFilename);
        await fs.promises.writeFile(filePath, buffer);
        try {
          db.prepare(
            'INSERT INTO media_files (id, user_id, filename, original_name, mime_type, size_bytes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          ).run(id, user.id, storedFilename, path.basename(originalName).slice(0, 200), mimeType, buffer.length, Date.now());
        } catch (error) {
          try {
            await fs.promises.unlink(filePath);
          } catch {
            // Ignore cleanup failures.
          }
          throw error;
        }

        return sendJson(req, res, 201, {
          id,
          filename: storedFilename,
          mimeType,
          size: buffer.length,
          url: `${getBaseUrl(req)}/api/media/${storedFilename}`,
        });
      }

      return sendJson(req, res, 404, { error: 'Endpoint tidak ditemukan' });
    } catch (error) {
      if (res.writableEnded || res.destroyed) return;
      const status = typeof error?.status === 'number' ? error.status : 500;
      if (status >= 500) {
        console.error('[memoa] Kesalahan server:', error);
        return sendJson(req, res, 500, { error: 'Terjadi kesalahan pada server' });
      }
      return sendJson(req, res, status, { error: error?.message || 'Permintaan tidak valid' });
    }
  });

  return { server, db };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number.parseInt(process.env.PORT || '4000', 10);
  const host = process.env.HOST || '127.0.0.1';
  const { server, db } = createMemoaServer();
  server.listen(port, host, () => {
    console.log(`Memoa Backend aktif di http://localhost:${port} (bind ${host})`);
  });
  let shuttingDown = false;
  function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Menerima ${signal}, menutup server...`);
    const forceExit = setTimeout(() => process.exit(1), 5000);
    forceExit.unref();
    server.close(() => {
      try {
        db.close();
      } catch {
        // Database already closed.
      }
      clearTimeout(forceExit);
      process.exit(0);
    });
  }
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}
