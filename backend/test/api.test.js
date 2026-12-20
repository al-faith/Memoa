import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createMemoaServer } from '../src/server.js';

const PNG_BYTES = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('hello-memoa-media-bytes'),
]);

async function jsonRequest(url, options = {}) {
  const res = await fetch(url, options);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { res, json, text };
}

describe('Memoa Backend API', () => {
  let server;
  let db;
  let baseUrl;
  let tempDir;
  let token;

  before(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'memoa-test-'));
    const instance = createMemoaServer({ dataDir: tempDir });
    server = instance.server;
    db = instance.db;
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db?.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('responds to health check', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.ok, true);
  });

  it('registers, rejects duplicates/invalid input, and logs in', async () => {
    const reg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Fielette', email: 'fielette@memoa.app', password: 'secret-password' }),
    });
    assert.equal(reg.status, 201);
    const regData = await reg.json();
    assert.ok(regData.token);
    assert.equal(regData.user.initials, 'FI');
    token = regData.token;

    const duplicate = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Other', email: 'fielette@memoa.app', password: 'secret-password' }),
    });
    assert.equal(duplicate.status, 409);

    const invalid = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Bad', email: 'not-an-email', password: 'secret-password' }),
    });
    assert.equal(invalid.status, 400);

    const badJson = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid json',
    });
    assert.equal(badJson.status, 400);

    const bad = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'fielette@memoa.app', password: 'wrong' }),
    });
    assert.equal(bad.status, 401);

    const ok = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'fielette@memoa.app', password: 'secret-password' }),
    });
    assert.equal(ok.status, 200);
  });

  it('syncs tasks, rich memos, folders, and advances revision', async () => {
    const syncRes = await fetch(`${baseUrl}/api/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        replace: true,
        baseRevision: 0,
        folders: [{ id: 'f1', name: 'Kuliah', color: 'sage' }],
        tasks: [{ id: 't1', title: 'Review catatan', folder: 'Kuliah', time: '14.00', priority: 'high', completed: false, dueDate: '2026-12-16', notes: 'Penting' }],
        memos: [{
          id: 'm1',
          title: 'Catatan Kimia',
          excerpt: 'Ringkasan reaksi',
          folder: 'Kuliah',
          color: 'lavender',
          editorMode: 'document',
          tags: ['Kimia'],
          blocks: [
            { id: 'b1', type: 'table', x: 0, y: 0, width: 100, height: 180, rows: [['Unsur', 'Simbol'], ['Hidrogen', 'H']], hasHeader: true },
          ],
        }],
      }),
    });
    assert.equal(syncRes.status, 200);
    const snapshot = await syncRes.json();
    assert.equal(snapshot.tasks.length, 1);
    assert.equal(snapshot.memos.length, 1);
    assert.equal(snapshot.memos[0].blocks[0].type, 'table');
    assert.equal(snapshot.folders[0].name, 'Kuliah');
    assert.equal(snapshot.revision, 1);

    const conflict = await fetch(`${baseUrl}/api/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ replace: true, baseRevision: 0, folders: [], tasks: [], memos: [] }),
    });
    assert.equal(conflict.status, 409);
    const conflictBody = await conflict.json();
    assert.equal(conflictBody.code, 'SYNC_CONFLICT');
    assert.equal(conflictBody.revision, 1);
    assert.equal(conflictBody.memos.length, 1);

    const wipe = await fetch(`${baseUrl}/api/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ replace: true }),
    });
    assert.equal(wipe.status, 400);

    const getSync = await fetch(`${baseUrl}/api/sync`, { headers: { Authorization: `Bearer ${token}` } });
    assert.equal(getSync.status, 200);
    const fetched = await getSync.json();
    assert.equal(fetched.revision, 1);
    assert.equal(fetched.memos.length, 1);
  });

  it('requires auth for media, enforces ownership, and supports Range/suffix ranges', async () => {
    const sample = PNG_BYTES;
    const up = await fetch(`${baseUrl}/api/media/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ filename: 'test.png', mimeType: 'image/png', base64: sample.toString('base64') }),
    });
    assert.equal(up.status, 201);
    const upData = await up.json();
    assert.ok(upData.url.includes('/api/media/'));
    assert.ok(!upData.url.includes('token='));

    const unauthenticated = await fetch(upData.url);
    assert.equal(unauthenticated.status, 401);

    const viaHeader = await fetch(upData.url, { headers: { Authorization: `Bearer ${token}`, Range: 'bytes=8-12' } });
    assert.equal(viaHeader.status, 206);
    assert.equal(await viaHeader.text(), 'hello');

    const viaQuery = await fetch(`${upData.url}?token=${encodeURIComponent(token)}`);
    assert.equal(viaQuery.status, 200);
    assert.deepEqual(Buffer.from(await viaQuery.arrayBuffer()), sample);

    const suffix = await fetch(upData.url, {
      headers: { Authorization: `Bearer ${token}`, Range: 'bytes=-8' },
    });
    assert.equal(suffix.status, 206);
    assert.equal(suffix.headers.get('content-range'), `bytes ${sample.length - 8}-${sample.length - 1}/${sample.length}`);

    const invalidRange = await fetch(upData.url, {
      headers: { Authorization: `Bearer ${token}`, Range: 'bytes=9999-10000' },
    });
    assert.equal(invalidRange.status, 416);

    const spoof = await fetch(`${baseUrl}/api/media/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ filename: 'fake.png', mimeType: 'image/png', base64: Buffer.from('not-a-png').toString('base64') }),
    });
    assert.equal(spoof.status, 415);

    const unsupported = await fetch(`${baseUrl}/api/media/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ filename: 'evil.html', mimeType: 'text/html', base64: Buffer.from('<script>').toString('base64') }),
    });
    assert.equal(unsupported.status, 415);

    const empty = await fetch(`${baseUrl}/api/media/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ filename: 'empty.png', mimeType: 'image/png', base64: '' }),
    });
    assert.equal(empty.status, 400);

    const otherReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Other User', email: 'other@memoa.app', password: 'secret-password' }),
    });
    assert.equal(otherReg.status, 201);
    const otherToken = (await otherReg.json()).token;

    const stolen = await fetch(upData.url, { headers: { Authorization: `Bearer ${otherToken}` } });
    assert.equal(stolen.status, 404);

    const stolenDelete = await fetch(upData.url, { method: 'DELETE', headers: { Authorization: `Bearer ${otherToken}` } });
    assert.equal(stolenDelete.status, 404);

    const ownerDelete = await fetch(upData.url, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    assert.equal(ownerDelete.status, 200);
    const gone = await fetch(upData.url, { headers: { Authorization: `Bearer ${token}` } });
    assert.equal(gone.status, 404);
  });

  it('sweeps unreferenced old media when a memo is deleted', async () => {
    const up = await fetch(`${baseUrl}/api/media/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ filename: 'photo.png', mimeType: 'image/png', base64: PNG_BYTES.toString('base64') }),
    });
    assert.equal(up.status, 201);
    const upload = await up.json();
    db.prepare('UPDATE media_files SET created_at = ? WHERE filename = ?').run(Date.now() - 2 * 60 * 60 * 1000, upload.filename);

    const memoRes = await fetch(`${baseUrl}/api/memos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        id: 'm-orphan',
        title: 'Dengan foto',
        blocks: [{ id: 'b1', type: 'image', url: upload.url, x: 0, y: 0, width: 100, height: 100 }],
      }),
    });
    assert.equal(memoRes.status, 201);

    const delMemo = await fetch(`${baseUrl}/api/memos/m-orphan`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(delMemo.status, 200);

    const remaining = db.prepare('SELECT COUNT(*) AS count FROM media_files WHERE filename = ?').get(upload.filename);
    assert.equal(remaining.count, 0);
  });
});

describe('Memoa Backend rate limiting', () => {
  let server;
  let db;
  let baseUrl;
  let tempDir;

  before(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'memoa-rate-limit-test-'));
    const instance = createMemoaServer({
      dataDir: tempDir,
      authRateLimit: { windowMs: 60_000, maxAttempts: 2 },
    });
    server = instance.server;
    db = instance.db;
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db?.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('returns 429 with Retry-After after too many auth attempts', async () => {
    const attempt = () => fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@memoa.app', password: 'wrong-password' }),
    });
    const first = await attempt();
    assert.equal(first.status, 401);
    const second = await attempt();
    assert.equal(second.status, 401);
    const third = await attempt();
    assert.equal(third.status, 429);
    assert.ok(Number(third.headers.get('retry-after')) >= 1);
  });
});
