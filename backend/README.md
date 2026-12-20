# Memoa Backend

Backend REST API mandiri berbasis **Node.js 24 + SQLite bawaan (`node:sqlite`)** — tanpa dependency berat, 100% gratis (Rp 0), tanpa kartu kredit.

## Fitur

- Autentikasi sungguhan (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/auth/profile`) dengan hashing `scrypt` dan token JWT HMAC-SHA256 (berlaku 30 hari).
- Rate limit percobaan autentikasi: default 30 permintaan / 15 menit per identitas, membalas `429` dengan header `Retry-After`.
- Sinkronisasi penuh (`GET /api/sync`, `POST /api/sync`) untuk profil (nama, inisial, email), folder, tugas, dan memo (termasuk seluruh blok tabel, list, foto, video, audio, coretan, dan gaya teks).
  - `POST /api/sync` menerima `baseRevision`; jika revisi di server sudah berubah, server membalas `409` dengan kode `SYNC_CONFLICT` beserta snapshot terbaru.
  - `replace: true` mengganti seluruh data milik user dalam satu transaksi.
- CRUD endpoint individual untuk `/api/tasks`, `/api/memos`, `/api/folders`.
- Upload dan streaming media (`/api/media/upload`, `GET /api/media/:filename`, `DELETE /api/media/:filename`):
  - Upload JSON base64 atau multipart, maksimal 45 MB, hanya tipe gambar/video/audio yang diizinkan (divalidasi dari MIME dan magic bytes).
  - `GET` media wajib autentikasi lewat header `Authorization: Bearer <token>` atau query `?token=<token>`, dan hanya pemilik file yang boleh menghapus.
  - Mendukung HTTP `Range` (`206 Partial Content` / `416`) agar pemutaran video dan audio mulus di HP.
  - File media yang tidak lagi direferensikan memo akan dibersihkan secara berkala (orphan sweep).
- Penutupan server yang rapi saat menerima `SIGINT`/`SIGTERM` (koneksi HTTP ditutup dan database ditutup).

## Cara Menjalankan

```powershell
cd backend
npm start
```

Default server berjalan di `http://127.0.0.1:4000` (hanya bisa diakses dari komputer yang sama).

Agar bisa diakses dari HP di Wi-Fi/hotspot yang sama, jalankan dengan bind ke semua antarmuka:

```powershell
$env:HOST = "0.0.0.0"
npm start
```

Lalu arahkan `EXPO_PUBLIC_API_URL` di aplikasi Memoa ke `http://<IP-laptop>:4000`, misalnya `http://192.168.1.10:4000`.

## Konfigurasi Environment

| Variabel | Default | Keterangan |
| :--- | :--- | :--- |
| `HOST` | `127.0.0.1` | Alamat bind HTTP. Gunakan `0.0.0.0` untuk akses dari perangkat lain di jaringan lokal. |
| `PORT` | `4000` | Port HTTP. |
| `MEMOA_CORS_ORIGIN` | `*` | Origin yang diizinkan untuk CORS. Untuk produksi web, isi origin spesifik (mis. `https://app.memoa.example`). |
| `MEMOA_PUBLIC_URL` | dari header `Host` | URL publik server yang dipakai saat menyusun URL file media hasil upload, mis. `https://api.memoa.example`. |
| `MEMOA_JWT_SECRET` | dibuat otomatis | Secret penandatanganan JWT minimal 16 karakter. Jika kosong, secret dibuat acak dan disimpan di folder data. |
| `MEMOA_TOKEN_TTL_SECONDS` | `2592000` (30 hari) | Masa berlaku token login. |

## Penyimpanan Data

- Database SQLite: `backend/data/memoa.db`.
- File upload: `backend/data/uploads/`.
- Secret JWT yang dibuat otomatis: di dalam folder data.
- **Jangan hapus folder `backend/data`** jika masih ada akun/data yang ingin dipertahankan. Backup folder tersebut untuk memindahkan server.

## Menjalankan Tes

```powershell
cd backend
npm test
```

Tes menggunakan folder sementara dan tidak menyentuh `backend/data`.
