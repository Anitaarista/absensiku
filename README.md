# AbsensiKu - Sistem Absensi Karyawan

Aplikasi absensi karyawan berbasis web yang berjalan sepenuhnya di browser tanpa memerlukan server backend. Semua data disimpan di localStorage browser.

## Fitur

### Admin
- Dashboard dengan statistik kehadiran hari ini
- Grafik statistik 7 hari terakhir
- Kelola karyawan (tambah, edit, hapus)
- Data absensi dengan filter, pagination, edit, dan hapus
- Generate QR Code untuk absensi (durasi dapat dikonfigurasi)
- Laporan absensi dengan rentang tanggal dan export CSV
- Mode gelap/terang

### Karyawan
- Scan QR Code menggunakan kamera perangkat
- Riwayat absensi pribadi
- Profil dan ubah password

## Teknologi

- **HTML5 / CSS3 / JavaScript** - Tanpa framework, pure vanilla
- **localStorage** - Penyimpanan data di browser
- **qrcode.js** - Generate QR Code (via CDN)
- **html5-qrcode** - Scan QR Code via kamera (via CDN)
- **Web Crypto API** - Hash password SHA-256
- **Canvas API** - Render grafik statistik

## Cara Menggunakan

### Pertama Kali
1. Buka aplikasi di browser
2. Buat akun admin dengan mengisi form setup
3. Login menggunakan akun admin yang baru dibuat

### Sebagai Admin
1. Tambahkan karyawan melalui menu "Kelola Karyawan"
2. Bagikan username dan password ke masing-masing karyawan
3. Untuk absensi QR, klik "Generate Kode QR" dan tampilkan ke karyawan
4. Pantau kehadiran melalui Dashboard dan Data Absensi
5. Buat laporan dan export ke CSV

### Sebagai Karyawan
1. Login menggunakan akun yang diberikan admin
2. Klik "Mulai Scan" untuk mengambil QR Code
3. Arahkan kamera ke QR Code yang ditampilkan admin
4. Lihat riwayat absensi di menu "Riwayat Absensi"

## Deploy ke GitHub Pages

1. Push repository ini ke GitHub
2. Buka **Settings** > **Pages**
3. Pada **Source**, pilih **GitHub Actions**
4. Push ke branch `main` akan otomatis deploy

## Keamanan

- Password di-hash menggunakan SHA-256 sebelum disimpan
- Tidak ada kredensial hardcoded dalam kode
- Semua data tersimpan lokal di browser pengguna
- Sesi login disimpan di localStorage

## Catatan

- Data tersimpan di localStorage browser, jika cache dihapus maka data akan hilang
- Untuk kamera QR scanner, diperlukan koneksi HTTPS (atau localhost)
- Kompatibel dengan browser modern (Chrome, Firefox, Safari, Edge)
