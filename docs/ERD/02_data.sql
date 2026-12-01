INSERT INTO user (user_id, first_name, last_name, email, password_hash, role, created_at) VALUES
  (1,  'Andi',     'Saputra',   'andi.saputra@gmail.com',   '$2y$10$hashsiswa01',   'siswa',   '2026-10-01 08:15:00'),
  (2,  'Siti',     'Nurhaliza', 'siti.nurhaliza@gmail.com', '$2y$10$hashsiswa02',   'siswa',   '2026-10-02 09:20:00'),
  (3,  'Budi',     'Santoso',   'budi.santoso@gmail.com',   '$2y$10$hashsiswa03',   'siswa',   '2026-10-03 10:05:00'),
  (4,  'Dewi',     'Lestari',   'dewi.lestari@gmail.com',   '$2y$10$hashsiswa04',   'siswa',   '2026-10-05 13:40:00'),
  (5,  'Rizky',    'Pratama',   'rizky.pratama@gmail.com',  '$2y$10$hashsiswa05',   'siswa',   '2026-10-08 15:10:00'),
  (6,  'Maya',     'Putri',     'maya.putri@gmail.com',     '$2y$10$hashsiswa06',   'siswa',   '2026-10-12 11:30:00'),
  (7,  'Fajar',    'Nugroho',   'fajar.nugroho@gmail.com',  '$2y$10$hashsiswa07',   'siswa',   '2026-10-18 19:00:00'),
  (8,  'Hendra',   'Wijaya',    'hendra@prestasiutama.id',  '$2y$10$hashlembaga01', 'lembaga', '2026-10-01 09:00:00'),
  (9,  'Rina',     'Kartika',   'rina@cerdasakademi.id',    '$2y$10$hashlembaga02', 'lembaga', '2026-10-02 10:00:00'),
  (10, 'Agus',     'Setiawan',  'agus@einsteinlearning.id', '$2y$10$hashlembaga03', 'lembaga', '2026-10-04 11:00:00'),
  (11, 'Dian',     'Permata',   'dian@geniustutor.id',       '$2y$10$hashlembaga04', 'lembaga', '2026-10-06 14:00:00'),
  (12, 'Eko',      'Prasetyo',  'eko@ruangbelajar.id',      '$2y$10$hashlembaga05', 'lembaga', '2026-10-10 16:00:00'),
  (13, 'Ratna',    'Sari',      'ratna@bintangpelajar.id',  '$2y$10$hashlembaga06', 'lembaga', '2026-10-15 12:00:00'),
  (14, 'Wahyu',    'Hidayat',   'wahyu@tunascerdas.id',     '$2y$10$hashlembaga07', 'lembaga', '2026-10-22 08:30:00'),
  (15, 'Muhammad', 'Syahrir',   'syahrir@pilar.id',         '$2y$10$hashadmin01',   'admin',   '2026-09-25 08:00:00'),
  (16, 'Zaidan',   'Iben',      'zaidan@pilar.id',          '$2y$10$hashadmin02',   'admin',   '2026-09-25 08:05:00'),
  (17, 'Muhammad', 'Pramudya',  'pramudya@pilar.id',        '$2y$10$hashadmin03',   'admin',   '2026-09-25 08:10:00'),
  (18, 'Bima',     'Gusti',     'bima@pilar.id',            '$2y$10$hashadmin04',   'admin',   '2026-09-25 08:15:00'),
  (19, 'Admin',    'Sistem',    'verifikator@pilar.id',     '$2y$10$hashadmin05',   'admin',   '2026-09-26 09:00:00');

INSERT INTO siswa (siswa_id, user_id, no_telepon, kota, jenjang) VALUES
  (1, 1, '081234567801', 'Jakarta Selatan', 'SMA'),
  (2, 2, '081234567802', 'Bandung',         'SMA'),
  (3, 3, '081234567803', 'Surabaya',        'SMP'),
  (4, 4, '081234567804', 'Yogyakarta',      'SMA'),
  (5, 5, NULL,           'Yogyakarta',      'SMP'),
  (6, 6, '081234567806', 'Semarang',        NULL),
  (7, 7, NULL,           NULL,              NULL);

INSERT INTO lembaga (
    lembaga_id, user_id, nama_lembaga, kota, kecamatan, alamat_lengkap,
    no_telepon, email_lembaga, deskripsi, logo_url, status_verifikasi, verified_at
) VALUES
  (1, 8,  'Bimbel Prestasi Utama',    'Jakarta Selatan', 'Kebayoran Baru', 'Jl. Radio Dalam No. 12',   '021-7201100',  'info@prestasiutama.id',  'Bimbingan belajar intensif SD, SMP, SMA dan persiapan SNBT.', '/img/logo-prestasi.png',     'verified', '2026-10-05 09:00:00'),
  (2, 9,  'Cerdas Akademi',           'Bandung',         'Coblong',        'Jl. Dago No. 88',          '022-2503300',  'halo@cerdasakademi.id',  'Fokus penguasaan konsep IPA dan bahasa untuk SMP dan SMA.',   '/img/logo-cerdas.png',       'verified', '2026-10-08 10:30:00'),
  (3, 10, 'Einstein Learning Center', 'Surabaya',        'Gubeng',         'Jl. Kertajaya No. 45',     '031-5024400',  'admin@einstein.id',      'Spesialis Fisika, Kimia, dan Biologi tingkat lanjut.',        '/img/logo-einstein.png',     'verified', '2026-10-12 14:15:00'),
  (4, 11, 'Genius Tutor',             'Yogyakarta',      'Depok',          'Jl. Kaliurang KM 6',       '0274-551200',  'kontak@geniustutor.id',  'Kelas kecil interaktif untuk siswa SD, SMP, dan SMA.',        NULL,                         'verified', '2026-10-15 11:00:00'),
  (5, 12, 'Ruang Belajar Indonesia',  'Semarang',        'Tembalang',      'Jl. Prof. Soedarto No. 21','024-7461100',  'cs@ruangbelajar.id',     'Program reguler dan persiapan SNBT terjangkau.',              '/img/logo-ruangbelajar.png', 'verified', '2026-10-20 16:00:00'),
  (6, 13, 'Bintang Pelajar',          'Yogyakarta',      NULL,             'Jl. Solo KM 8',            '0274-489000',  'info@bintangpelajar.id', NULL,                                                          NULL,                         'rejected', NULL),
  (7, 14, 'Bimbel Tunas Cerdas',      'Medan',           'Medan Baru',     NULL,                       '061-8210099',  NULL,                     'Lembaga baru untuk persiapan masuk PTN.',                     NULL,                         'pending',  NULL);

INSERT INTO admin (admin_id, user_id) VALUES
  (1, 15),
  (2, 16),
  (3, 17),
  (4, 18),
  (5, 19);

INSERT INTO lembaga_mapel (lembaga_id, mapel_id, harga_per_bulan) VALUES
  (1, 1, 500000),
  (1, 6, 550000),
  (1, 9, 750000),
  (2, 1, 400000),
  (2, 2, 420000),
  (2, 3, 450000),
  (3, 6, 600000),
  (3, 7, 600000),
  (3, 8, 580000),
  (4, 1, 350000),
  (4, 2, 320000),
  (4, 3, 350000),
  (5, 1, 400000),
  (5, 9, 650000);

INSERT INTO promosi (promosi_id, lembaga_id, judul, deskripsi, tanggal_mulai, tanggal_akhir, status) VALUES
  (1, 1, 'Promo Awal Semester',        'Potongan 15% untuk pendaftaran program reguler SMA.', '2026-10-01', '2026-12-31', 'aktif'),
  (2, 1, 'Early Bird SNBT Gelombang 1','Diskon biaya daftar Rp 100.000.',                     '2026-09-01', '2026-09-30', 'berakhir'),
  (3, 2, 'Gratis Try Out IPA Nasional', 'Try out gratis setiap Sabtu untuk siswa pendaftar.', '2026-10-15', '2026-12-20', 'aktif'),
  (4, 3, 'Paket Hemat Saintek',        'Gratis modul praktikum Fisika dan Kimia.',            '2026-11-01', '2026-12-25', 'aktif'),
  (5, 4, 'Promo Siswa Baru Sleman',    NULL,                                                  '2026-12-01', '2027-01-15', 'draft'),
  (6, 5, 'Diskon Rombongan 20%',       'Daftar bertiga bersama teman lebih hemat 20%.',       '2026-10-25', '2026-12-30', 'aktif');

INSERT INTO ulasan (ulasan_id, siswa_id, lembaga_id, rating, komentar, created_at) VALUES
  (1, 1, 1, 5, 'Pengajarnya sangat sabar dan materinya mudah dipahami.',        '2026-10-12 10:00:00'),
  (2, 2, 1, 4, 'Fasilitas kelas nyaman dan modul latihannya lengkap.',          '2026-10-14 14:20:00'),
  (3, 3, 1, 5, NULL,                                                            '2026-10-16 09:45:00'),
  (4, 2, 2, 5, 'Konsep IPA dijelaskan runtut dari dasar sampai soal HOTS.',     '2026-10-18 16:10:00'),
  (5, 4, 2, 4, 'Lokasi strategis dekat kampus dan jadwal fleksibel.',           '2026-10-20 11:30:00'),
  (6, 3, 3, 5, 'Sangat membantu persiapan olimpiade fisika dan kimia.',         '2026-10-22 15:00:00'),
  (7, 1, 3, 4, 'Pembahasan soal kimia mendalam, cocok untuk persiapan ujian.',  '2026-10-25 13:15:00'),
  (8, 4, 4, 3, 'Biaya terjangkau untuk pelajar di Yogyakarta, namun ruang tunggu agak sempit.', '2026-10-27 17:40:00'),
  (9, 5, 4, 5, NULL,                                                            '2026-10-29 19:05:00');

INSERT INTO favorit (favorit_id, siswa_id, lembaga_id, ditambahkan_at) VALUES
  (1, 1, 1, '2026-10-10 08:30:00'),
  (2, 1, 4, '2026-10-11 09:00:00'),
  (3, 2, 1, '2026-10-12 12:15:00'),
  (4, 2, 2, '2026-10-13 14:00:00'),
  (5, 3, 3, '2026-10-15 16:45:00'),
  (6, 4, 1, '2026-10-18 10:20:00'),
  (7, 4, 4, '2026-10-19 11:10:00'),
  (8, 5, 2, '2026-10-21 15:50:00');

INSERT INTO perbandingan (perbandingan_id, siswa_id, created_at) VALUES
  (1, 1, '2026-10-11 09:15:00'),
  (2, 2, '2026-10-13 14:30:00'),
  (3, 3, '2026-10-16 17:00:00'),
  (4, 4, '2026-10-19 11:30:00'),
  (5, 5, '2026-10-22 16:00:00');

INSERT INTO perbandingan_detail (perbandingan_id, lembaga_id) VALUES
  (1, 1),
  (1, 2),
  (1, 3),
  (2, 1),
  (2, 2),
  (3, 3),
  (3, 5),
  (4, 2),
  (4, 4),
  (5, 1),
  (5, 4);

INSERT INTO riwayat_pencarian (riwayat_id, siswa_id, keyword, filter_kota, filter_mapel, dicari_at) VALUES
  (1, 1, 'UTBK',       'Jakarta Selatan', 'SNBT',       '2026-10-10 08:00:00'),
  (2, 2, NULL,         'Bandung',         'IPA',        '2026-10-12 11:45:00'),
  (3, 3, 'Einstein',   'Surabaya',        NULL,         '2026-10-15 16:00:00'),
  (4, 4, 'Matematika', NULL,              'Matematika', '2026-10-18 10:00:00'),
  (5, 5, NULL,         'Yogyakarta',      NULL,         '2026-10-21 15:20:00'),
  (6, 6, 'Privat',     'Semarang',        NULL,         '2026-10-24 13:10:00');

INSERT INTO kunjungan_profil (kunjungan_id, lembaga_id, siswa_id, dikunjungi_at) VALUES
  (1,  1, 1,    '2026-10-10 08:10:00'),
  (2,  1, 2,    '2026-10-12 12:00:00'),
  (3,  1, NULL, '2026-10-13 09:30:00'),
  (4,  1, 4,    '2026-10-18 10:15:00'),
  (5,  2, 2,    '2026-10-13 13:50:00'),
  (6,  2, NULL, '2026-10-15 14:10:00'),
  (7,  3, 3,    '2026-10-15 16:30:00'),
  (8,  3, NULL, '2026-10-20 11:00:00'),
  (9,  4, 4,    '2026-10-19 11:05:00'),
  (10, 4, 5,    '2026-10-21 15:40:00');
