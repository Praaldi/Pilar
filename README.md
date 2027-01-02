# Pilar
Web Pusat Informasi dan Layanan Akses Bimbingan Belajar (PILAR), yang kami kembangkan bertujuan untuk membantu para siswa yang sedang mencari bimbingan belajar tambahan yang sesuai dengan keinginan mereka, serta diaplikasi kami meyediakan fitur pembanding antar lembaga bimbingan belajar sehingga memudahkan siswa yang merasa bimbang untuk memilih lembaga mana yang bagus. Disisi lain, kami juga membantu untuk para lembaga bimbingan belajar mempromosikan lembaganya menjadi lebih terkenal serta dapat memiliki banyak siswa.

# Anggota Kelompok 
* Muhammad Syahrir (25523154)
* Muhammad Zaidan iben (25523055)
* Muhammad Pramudya Aldiansyah (25523082)
* Bima Gusti Ramadan (25523261)

# Proses Bisnis
Aplikasi berbasis web yang kami buat bertujuan untuk membantu siswa atau siswi untuk mencari layanan bimbingan belajar yang tepat dan sesuai dengan keinginan mereka. Pengguna dapat mencari bimbel berdasarkan lokasi, biaya, dan mata pelajaran. sistem akan menampilkan daftar bimbel serta informasi detail mengenai  bimbel dan juga dapat membandingkan bimbel jika memang pengguna ingin menggunakan fitur itu. setelah pengguna menemukan bimbel yang sesuai dengan keinginan mereka, pengguna dapat menghubungi penyedia bimbel untuk mendapatkan informasi lebih lanjut mengenai bimbel dan melakukan pendaftaran bimbel.

# Masalah 
Masalah yang kami lihat yaitu dengan adanya siswa yang merasa kesulitan dalam mencari bimbingan belajar yang bagus serta sesuai dengan klasifikasi yang di inginkan. dengan adanya aplikasi ini kami beharap para siswa yang sedang mencari bimbingan belajar tambahan menjadi lebih mudah dan tepat dengan pilihan yang mereka inginkan 

# Pelaku
* Pengguna siswa
* lembaga bimbel atau bimbingan belajar
* admin sistem

# Cara Menjalankan (Back-end + MySQL)

1. Import skema database dari `docs/ERD/01_skema.sql` (atau `docs/ERD/pilar.sql`) lalu data dari `docs/ERD/02_data.sql` ke MySQL/MariaDB dengan nama database `pilar`.
2. Masuk ke folder `back-end`, lalu salin `.env.example` menjadi `.env` dan sesuaikan kredensial database (`DB_USER`, `DB_PASSWORD`, `DB_NAME`). Isi `JWT_SECRET` dengan string acak panjang (minimal 32 karakter), misalnya hasilkan dengan:
   ```
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
   Server akan menolak berjalan jika `JWT_SECRET` belum diisi.
3. Install dependensi dan jalankan migrasi:
   ```
   npm install
   npm run migrate
   npm run seed:demo   # opsional: membuat akun demo untuk tombol login cepat
   npm start
   ```
4. Buka halaman `index.html` / `login.html` melalui web server statis atau langsung di browser. Back-end berjalan di `http://localhost:3000`.

> **Catatan keamanan:** akun demo memakai password yang tertulis di halaman login (`demo.html` / `login.html`). `npm run seed:demo` sengaja menolak berjalan di `NODE_ENV=production` atau database remote. Jangan gunakan akun demo di lingkungan produksi; untuk produksi, daftarkan akun admin sendiri dan ganti password secara berkala.

Jika database sudah pernah di-import sebelum penambahan fitur foto profil dan galeri foto lembaga, cukup jalankan `npm run migrate` agar kolom `user.foto_url` dan tabel `lembaga_foto` ditambahkan tanpa menghapus data.
