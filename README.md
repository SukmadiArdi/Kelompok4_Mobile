# LokalTrip

**LokalTrip** adalah aplikasi mobile (Android, iOS, dan Expo Web) untuk eksplorasi wisata budaya autentik Nusantara, peta interaktif destinasi *hidden gems* berbasis GPS & geofencing, serta *marketplace* kriya pengrajin lokal UMKM Indonesia. Aplikasi ini membantu wisatawan menemukan pengalaman budaya otentik sekaligus memberdayakan pemandu lokal dan perajin tradisional.

---

## Tech Stack

- **Framework:** React Native `0.88` + Expo SDK `58` + Expo Router (file-based navigation) + TypeScript
- **Database & Backend:** Supabase Cloud (PostgreSQL + Supabase Auth) dengan *offline-first* fallback pre-seeded lokal (`src/data/seed.ts`, `AsyncStorage`, dan `expo-secure-store`)
- **Peta & Navigasi:** `react-native-maps` / Leaflet (Web & Native WebView), `expo-location` (GPS & Geofencing), serta OSRM Routing & Open-Meteo Weather API
- **Notifikasi & Media:** `expo-notifications` (Local & Push Notifications), `expo-image-picker`, dan dukungan tema terang/gelap (Dark Mode)

---

## Akun Demo (Wajib Aktif)

Anda dapat masuk menggunakan kredensial berikut pada halaman **Login**, atau menekan tombol **Masuk Cepat (Akun Demo)** untuk langsung mencoba aplikasi tanpa registrasi:

| Role | Email / Username | Password |
| :--- | :--- | :--- |
| Admin / Kurator | `admin@lokaltrip.id` | `Demo1234!` |
| Pengguna (Traveler) | `arya.wibowo@lokaltrip.id` | `password123` |

> **Catatan:** Kedua akun demo di atas aktif di semua mode (baik terhubung ke Supabase Cloud maupun mode offline / clean clone tanpa `.env`), dan seluruh katalog utama sudah terisi data realistis siap pakai (6+ wisata budaya, 10–36 *hidden gems*, dan 12 produk kriya UMKM).

---

## Fitur Utama

1. **Autentikasi & Manajemen Profil**
   - Login, Registrasi, Lupa Kata Sandi, serta tombol 1-klik **Masuk Cepat (Akun Demo)**.
   - Penyimpanan sesi JWT aman menggunakan `expo-secure-store` (dengan fallback aman di Web) serta edit profil dan unggah foto profil.
2. **Eksplorasi Wisata Budaya & Pemesanan (Booking + E-Ticket)**
   - Katalog workshop seni, wisata adat, kuliner tradisi, dan petualangan alam dengan filter kategori, pencarian, jadwal kegiatan, serta estimasi biaya perjalanan.
   - Pemesanan jadwal tur lengkap dengan rekomendasi kriya khas destinasi dan penerbitan **E-Ticket** digital.
3. **Peta Interaktif Hidden Gems, GPS, Geofencing & Cuaca Real-Time**
   - Peta interaktif 36 destinasi *hidden gems* Nusantara (6 kategori & berbagai wilayah Indonesia) lengkap dengan info tiket masuk, etika wisata, ulasan komunitas, dan bookmark.
   - Deteksi posisi GPS pengguna, rute navigasi OSRM, notifikasi geofencing area wisata, serta prakiraan cuaca real-time destinasi.
4. **Toko Kriya UMKM & Keranjang Belanja**
   - Katalog produk kriya pengrajin lokal (Wastra & Batik, Gerabah & Keramik, Anyaman Bambu, Ukiran Kayu) beserta kisah dan filosofi perajin.
   - Fitur favorit produk, keranjang belanja (*cart*), pengaturan jumlah item, dan perhitungan subtotal otomatis.
5. **Notifikasi, Preferensi Tema & Persistensi Offline-First**
   - Dukungan *push/local notifications* dan pengingat perjalanan.
   - Mode Gelap/Terang (*Dark Mode*) serta penyimpanan lokal persisten untuk keranjang, booking, bookmark, dan preferensi pengguna.

---

## Cara Menjalankan Lokal

1. Clone repository ini dan masuk ke direktori proyek:
   ```bash
   git clone <URL_REPOSITORY_GITHUB>
   cd Kelompok4_Mobile
   ```
2. Salin template konfigurasi environment variable (opsional — tanpa `.env`, aplikasi tetap berjalan penuh menggunakan data seed lokal di `src/data/seed.ts`):
   ```bash
   cp .env.example .env
   ```
   *(Jika menggunakan Supabase Cloud, isi `EXPO_PUBLIC_SUPABASE_URL` dan `EXPO_PUBLIC_SUPABASE_ANON_KEY` pada file `.env`.)*
3. Instalasi dependency:
   ```bash
   npm install
   ```
4. Jalankan aplikasi:
   - **Development Server (Android / iOS / Web):**
     ```bash
     npx expo start
     ```
   - **Preview Web Lokal:**
     ```bash
     npx expo start --web
     ```
   - **Build Bundle Web Statis (`dist/`):**
     ```bash
     npx expo export --platform web
     npx serve dist
     ```

---

## Video Marketing & Pameran

- **Instagram (Publik):** `https://www.instagram.com/reel/...` *(ganti dengan tautan Reels publik Anda yang mencantumkan/men-tag `gitkarya.rajatransform.com`)*

---

## Rilis APK & Preview Web (Khusus Mobile)

- Unduh file **`app.apk`** (Android siap install) dan **`web-dist.zip`** (bundle preview web instan) versi terbaru pada halaman **GitHub Releases** repository ini (`v1.0.0 - Final Release`).

---

## Screenshot Aplikasi

> *(Tambahkan screenshot halaman Login, Beranda, Wisata & E-Ticket, Peta Hidden Gems, Toko Kriya, dan Profil pada folder `assets/screenshots/` lalu tautkan di bagian ini sebelum publikasi final.)*
