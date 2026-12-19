<div align="center">
  <img src="./assets/memoa-app-icon.png" alt="Memoa Logo" width="92" height="92" />

  <h1>Memoa</h1>
  <p><strong>Satu ruang tenang untuk semua catatan dan rencanamu.</strong></p>
  <p>
    Aplikasi pencatatan bebas dan planner tugas bergaya <em>Warm Botanical Paper</em> dengan editor kaya elemen,
    animasi transisi halus, penyimpanan lokal di memori HP, sinkronisasi ke backend Memoa, serta dukungan opsional Login Google &amp; Firebase.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Expo-~58.0-1C2024?style=flat-square&logo=expo&logoColor=white" alt="Expo" />
    <img src="https://img.shields.io/badge/React_Native-0.88-4E745E?style=flat-square&logo=react&logoColor=white" alt="React Native" />
    <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Storage-Local--First-447A5A?style=flat-square" alt="Local-First" />
    <img src="https://img.shields.io/badge/Firebase-Optional_Sync-DD2C00?style=flat-square&logo=firebase&logoColor=white" alt="Firebase Optional" />
  </p>
</div>

---

## Mengapa Memoa?

Memoa dirancang supaya mencatat dan mengatur rencana harian terasa **tenang, bebas, dan tidak penuh sesak** — tanpa tergantung koneksi internet atau server berbayar.

- **Local-First (Utama di Memori HP):** Semua catatan, tugas, folder, foto, video, dan rekaman suara tersimpan langsung di perangkat menggunakan `AsyncStorage`. Siap dipakai offline kapan saja, termasuk saat sudah dibuild menjadi APK.
- **Sinkronisasi ke Backend Memoa:** Login email/password ke backend lokal (`../backend`) menyimpan data dan media ke server sendiri. Konflik revisi ditangani otomatis dengan snapshot terbaru dari server.
- **Desain Tonal Tanpa Garis Kaku:** Menggunakan palet *Warm Botanical Paper* (Mode Terang) dan *Deep Forest Velvet* (Mode Gelap) dengan hierarki permukaan yang lembut.
- **Animasi di Setiap Transisi:** Perpindahan layar, indikator tab yang meluncur dengan fisika pegas (*spring*), tombol responsif, progress bar animasi, dan transisi layout yang halus — otomatis dinonaktifkan saat pengaturan *Reduce Motion* perangkat aktif.

---

## Fitur Utama

### 1. Studio Catatan Bebas (Dokumen & Kanvas)
- **Nulis Bebas + Ribbon di Atas:** Langsung mengetik di halaman terbuka tanpa kotak/kapsul yang membatasi, dengan toolbar format dan sisipkan elemen yang menempel rapi di bagian atas.
- **Tarik Sudut Kanan Bawah & Teks di Samping Media:** Elemen **Foto, Video, Audio, Tabel, Coretan, Checklist, dan Kutipan** memiliki *handle* seret di sudut kanan bawah untuk mengatur lebar dan tinggi secara langsung. Perkecil elemen agar teks bisa ditulis tepat di sampingnya (kiri atau kanan).
- **Mode Kanvas Bebas:** Opsi berpindah ke papan kanvas bebas untuk memindah posisi dan mengatur ukuran setiap elemen secara leluasa.
- **Format Teks Lengkap:** **Bold**, *Italic*, Underline, Strikethrough, pilihan font (`Sans`, `Serif`, `Mono`, `Round`), ukuran `12–34pt`, preset `H1 / H2 / Body`, perataan teks, warna teks, serta stabilo (*highlight*).
- **Elemen Kaya:** Foto (Galeri/Kamera), Video (Galeri/Rekam), Audio (rekam langsung + pemutar), Tabel interaktif (tambah/hapus baris & kolom, header), List (`•` & bernomor), Checklist berprogres, Coretan SVG (pilihan warna, tebal pena, undo), Kutipan, dan Garis Pemisah.
- **Organisasi & Ekspor:** Folder kustom, tag, sematkan (*pin*), favorit, arsip, 6 tema kertas catatan (*Sage, Krem, Persik, Ungu, Langit, Mawar*), serta bagikan/ekspor teks.

### 2. Planner Tugas & Fokus Harian
- **Fokus Hari Ini:** Ringkasan progres harian dan langkah terdekat di Beranda.
- **Manajemen Tugas:** Tanggal rencana lokal, jam tervalidasi, prioritas (*Tinggi / Menengah / Rendah* dengan aksen bar warna), catatan kecil, penanda tugas terlewat, dan filter folder/status.

### 3. Akun, Sinkronisasi, & Cadangan Cloud Opsional
- **Backend Memoa (utama):** Login/daftar dengan email & password, sinkronisasi data + upload media ke server Memoa sendiri (lihat [`../backend/README.md`](../backend/README.md)).
- **Google + Firebase (opsional):** Login Google dan sinkronisasi profil Firestore tetap tersedia — aplikasi tetap berjalan penuh secara lokal tanpa login.
- Aturan keamanan Firestore sudah disiapkan di [`firestore.rules`](./firestore.rules) (akses khusus pemilik akun + validasi skema).

---

## Tech Stack

| Lapisan | Teknologi |
| :--- | :--- |
| **Framework** | Expo SDK `~58` & Expo Router |
| **UI & Animasi** | React Native `0.88`, `Animated` API, `LayoutAnimation`, `@expo/vector-icons` |
| **Bahasa** | TypeScript + ESLint (`eslint-config-expo`) |
| **Penyimpanan Lokal** | `@react-native-async-storage/async-storage` |
| **Media & Gambar** | `expo-image-picker`, `expo-audio`, `expo-file-system`, `react-native-svg` |
| **Sinkronisasi** | Backend Memoa (Node.js + SQLite), `fetch` + token JWT |
| **Cloud Opsional** | `firebase` (Auth + Firestore), `expo-auth-session`, `expo-web-browser` |
| **Testing** | `vitest` (unit test util) |

---

## Menjalankan Secara Lokal

### 1. Instalasi & Jalankan
```powershell
npm install
npx expo start -c
```
Scan QR code menggunakan aplikasi **Expo Go** di HP Android/iOS, atau tekan `w` untuk membuka versi Web.

### 2. Menjalankan Backend Memoa *(untuk login & sinkronisasi)*
```powershell
cd ../backend
npm start
```
- Di Web, aplikasi otomatis memakai `http://localhost:4000`.
- Di HP, backend harus bind ke `0.0.0.0` (lihat README backend) dan aplikasi memakai IP dev server Expo secara otomatis.
- Untuk mengatur manual, isi `EXPO_PUBLIC_API_URL` di `.env.local` (lihat `.env.example`).

### 3. Mengaktifkan Login Google & Firebase *(Opsional)*
1. Buat project di [Firebase Console](https://console.firebase.google.com/) (**Spark Plan / Rp 0**).
2. Aktifkan **Authentication → Sign-in method** (**Google** dan/atau **Email/Password**).
3. Aktifkan **Firestore Database** dan terapkan isi [`firestore.rules`](./firestore.rules) pada tab **Rules**.
4. Salin `.env.example` menjadi `.env.local` lalu isi konfigurasi Firebase dan `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.
5. Jalankan ulang dengan `npx expo start -c`.

### 4. Pemeriksaan Kualitas
```powershell
npm run lint
npm run typecheck
npm test
```

---

## Build Android APK (EAS)

Konfigurasi build sudah tersedia di [`eas.json`](./eas.json):

```powershell
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

- Profil `preview` menghasilkan file **APK** untuk dipasang langsung di perangkat Android.
- Profil `production` menghasilkan **AAB** untuk Google Play.
