# Memoa

Frontend aplikasi pencatatan dan tugas berbasis React Native + Expo Router.

## Jalankan di HP

```powershell
cd memoa
npx expo start -c
```

Scan QR code memakai aplikasi Expo Go. Pada halaman masuk, isi email dan password apa saja atau pilih salah satu ikon metode masuk untuk membuka beranda.

## Fitur frontend

- Splash/onboarding dan halaman masuk
- Beranda dengan pencarian, tangkap memo cepat, dan akses cepat tambah tugas
- Daftar tugas, prioritas, checklist, pencarian, dan progres harian
- Ruang memo dengan pencarian isi/label, filter folder, pin, favorit, arsip, dan urutan memo
- Editor memo lengkap: isi catatan, folder, label, warna, checklist, pengingat lokal, pin, favorit, dan arsip
- Detail memo interaktif: centang checklist, sematkan, favoritkan, arsipkan, duplikasi, edit, dan hapus
- Pengelola folder: buat, ubah nama, lihat jumlah memo, dan hapus dengan pemindahan memo yang aman
- Profil lokal, tema, bahasa, tampilan ringkas, urutan memo, preferensi pengingat lokal, pemulihan data demo, dan hapus data lokal
- Seluruh perubahan tersimpan lokal di perangkat melalui AsyncStorage
- Navigasi tab kustom yang responsif

Data tersimpan secara lokal di perangkat. Backend, autentikasi sungguhan, sinkronisasi cloud, dan notifikasi sistem sungguhan belum termasuk dalam cakupan frontend; opsi pengingat di aplikasi ini adalah preferensi lokal yang sudah berfungsi pada UI.

## Build Android

Konfigurasi build sudah tersedia di `eas.json`.

```powershell
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

Profil `preview` menghasilkan APK untuk dipasang langsung di Android. Profil `production` menghasilkan AAB untuk Google Play.
