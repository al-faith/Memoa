# Memoa

Aplikasi pencatatan kaya fitur dan planner tugas berbasis **React Native + Expo Router** dengan **Backend mandiri Node.js + SQLite**.

## Cara Menjalankan (Backend + Frontend)

### 1. Jalankan Backend (Terminal 1)
```powershell
cd backend
npm start
```
Backend berjalan di `http://localhost:4000` (gratis Rp 0, memakai `node:sqlite` bawaan Node.js 24).

### 2. Jalankan Aplikasi di HP / Web (Terminal 2)
```powershell
cd memoa
npx expo start -c
```
Scan QR code memakai **Expo Go**. Saat di Wi-Fi/hotspot yang sama, Memoa otomatis mendeteksi IP laptop untuk menyambungkan ke backend — atau bisa diatur manual di **Pengaturan → Backend & Sinkronisasi**. Aplikasi juga tetap berjalan lancar dalam **Mode Offline Lokal** walau backend sedang mati.

## Menghubungkan ke Firebase & Login Google (Rp 0 Spark Plan)

1. Buka [Firebase Console](https://console.firebase.google.com/) → buat project baru (tetap di **Spark Plan / Gratis Rp 0**, tanpa kartu kredit).
2. Aktifkan **Authentication → Sign-in method**: nyalakan **Email/Password** dan **Google**.
3. Aktifkan **Firestore Database** → buat database dalam mode standar/production, lalu salin isi [firestore.rules](firestore.rules) ke tab **Rules** di Firebase Console dan klik **Publish**.
4. Di **Project Settings → Your apps → Web app (`</>`)**, salin konfigurasi Firebase-nya.
5. Di folder `memoa/`, salin `.env.example` menjadi `.env.local` lalu isi:
   - `EXPO_PUBLIC_FIREBASE_API_KEY`, `AUTH_DOMAIN`, `PROJECT_ID`, `STORAGE_BUCKET`, `MESSAGING_SENDER_ID`, `APP_ID`
   - Untuk Login Google di HP (Expo Go), isi juga `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (ambil dari **Authentication → Sign-in method → Google → Web SDK configuration → Web client ID**).
6. Restart Expo dengan `npx expo start -c`.

## Fitur Utama

- **Backend & Sinkronisasi Penuh**: Daftar akun, masuk (JWT + scrypt), sinkronisasi otomatis profil, folder, tugas, dan memo, serta upload/streaming media (foto, video, audio).
- **Studio Catatan Mode Dokumen + Kanvas**:
  - **Mode Dokumen** (default): tampilan catatan vertikal rapi ala aplikasi catatan modern dengan toolbar format menempel di bawah.
  - **Mode Kanvas Bebas**: geser posisi dan ubah ukuran blok bebas dari handle sudut.
  - **Elemen Lengkap**: Teks (Bold, Italic, Underline, Strikethrough, Font Sans/Serif/Mono/Round, Ukuran 12–34pt, H1/H2/Body, Perataan, Warna Teks, Stabilo/Highlight), Foto (Galeri/Kamera), Video (Galeri/Rekam), Audio (Rekam + Putar + Waveform), Tabel interaktif (tambah/hapus baris & kolom, header), List (Bullet & Bernomor), Checklist, Coretan SVG (pilihan warna, ketebalan pena, undo), Kutipan, dan Garis Pemisah.
  - **Kontrol Ukuran Elemen**: Preset lebar cepat (`S / M / L / Full`), penyesuaian tinggi, geser atas/bawah, duplikat, dan hapus.
  - **Template Cepat**: Rapat, Jurnal, dan Belajar, plus fitur Bagikan/Ekspor teks.
- **Animasi di Setiap Transisi**: Navigasi layar, perpindahan tab dengan indikator pill meluncur, tombol dengan efek pegas, progress bar halus, dan animasi layout saat menyaring atau menambah elemen.
- **Palet Warna Matang**: Identitas Warm Paper & Botanical Sage khas Memoa dengan hierarki warna lebih dalam di mode Terang dan Gelap, plus 6 tema kertas memo (Sage, Krem, Persik, Ungu, Langit, Mawar).
