-- 1. Pertanyaan bisnis: Lembaga bimbel terverifikasi mana saja yang menawarkan mata pelajaran Matematika beserta kota, kecamatan, dan harga per bulannya (urut termurah)?
--    Halaman/fitur    : Beranda (index.html - Cari Bimbel) & Dashboard Siswa (dashboard-siswa.html - Cari Bimbel)
--    Jumlah baris     : 4 baris
SELECT
    l.lembaga_id,
    l.nama_lembaga,
    l.kota,
    l.kecamatan,
    mp.nama_mapel,
    lm.harga_per_bulan
FROM lembaga l
JOIN lembaga_mapel lm
    ON l.lembaga_id = lm.lembaga_id
JOIN mata_pelajaran mp
    ON lm.mapel_id = mp.mapel_id
WHERE l.status_verifikasi = 'verified'
  AND mp.nama_mapel = 'Matematika'
ORDER BY lm.harga_per_bulan ASC, l.nama_lembaga ASC;

-- 2. Pertanyaan bisnis: Lembaga bimbel terverifikasi mana saja yang belum memiliki ulasan siswa sama sekali?
--    Halaman/fitur    : Dashboard Admin (dashboard-admin.html - Kelola Lembaga / Laporan)
--    Jumlah baris     : 1 baris
SELECT
    l.lembaga_id,
    l.nama_lembaga,
    l.kota,
    l.status_verifikasi
FROM lembaga l
LEFT JOIN ulasan u
    ON l.lembaga_id = u.lembaga_id
WHERE l.status_verifikasi = 'verified'
  AND u.ulasan_id IS NULL
ORDER BY l.nama_lembaga ASC;

-- 3. Pertanyaan bisnis: Lembaga bimbel terverifikasi mana saja yang memiliki rata-rata rating minimal 4.5 dan sudah diulas minimal 2 siswa?
--    Halaman/fitur    : Beranda (index.html - Bimbel Populer) & Dashboard Siswa (dashboard-siswa.html - Bimbel Terpopuler)
--    Jumlah baris     : 3 baris
SELECT
    l.lembaga_id,
    l.nama_lembaga,
    l.kota,
    COUNT(u.ulasan_id) AS jumlah_ulasan,
    ROUND(AVG(u.rating), 2) AS rata_rata_rating
FROM lembaga l
JOIN ulasan u
    ON l.lembaga_id = u.lembaga_id
WHERE l.status_verifikasi = 'verified'
GROUP BY l.lembaga_id, l.nama_lembaga, l.kota
HAVING AVG(u.rating) >= 4.5
   AND COUNT(u.ulasan_id) >= 2
ORDER BY rata_rata_rating DESC, jumlah_ulasan DESC;

-- 4. Pertanyaan bisnis: Dalam sesi perbandingan milik siswa Andi Saputra (user_id = 1), lembaga bimbel apa saja yang dibandingkan beserta kota, harga termurah, harga termahal, dan jumlah mapelnya?
--    Halaman/fitur    : Dashboard Siswa (dashboard-siswa.html - Bandingkan Bimbel)
--    Jumlah baris     : 3 baris
SELECT
    CONCAT(usr.first_name, ' ', usr.last_name) AS nama_siswa,
    p.perbandingan_id,
    l.nama_lembaga,
    l.kota,
    MIN(lm.harga_per_bulan) AS harga_termurah,
    MAX(lm.harga_per_bulan) AS harga_termahal,
    COUNT(lm.mapel_id) AS jumlah_mapel
FROM user usr
JOIN siswa s
    ON usr.user_id = s.user_id
JOIN perbandingan p
    ON s.siswa_id = p.siswa_id
JOIN perbandingan_detail pd
    ON p.perbandingan_id = pd.perbandingan_id
JOIN lembaga l
    ON pd.lembaga_id = l.lembaga_id
JOIN lembaga_mapel lm
    ON l.lembaga_id = lm.lembaga_id
WHERE usr.user_id = 1
GROUP BY usr.user_id, usr.first_name, usr.last_name, p.perbandingan_id,
         l.lembaga_id, l.nama_lembaga, l.kota
ORDER BY harga_termurah ASC;

-- 5. Pertanyaan bisnis: Lembaga bimbel terverifikasi dan mata pelajaran apa saja yang biaya per bulannya lebih rendah daripada rata-rata biaya seluruh kursus di PILAR?
--    Halaman/fitur    : Dashboard Siswa (dashboard-siswa.html - Cari Bimbel / Filter Harga Terjangkau)
--    Jumlah baris     : 7 baris
SELECT
    l.nama_lembaga,
    l.kota,
    mp.nama_mapel,
    lm.harga_per_bulan
FROM lembaga l
JOIN lembaga_mapel lm
    ON l.lembaga_id = lm.lembaga_id
JOIN mata_pelajaran mp
    ON lm.mapel_id = mp.mapel_id
WHERE l.status_verifikasi = 'verified'
  AND lm.harga_per_bulan < (
      SELECT AVG(harga_per_bulan)
      FROM lembaga_mapel
  )
ORDER BY lm.harga_per_bulan ASC, l.nama_lembaga ASC;

-- 6. Pertanyaan bisnis: Siapa saja siswa yang menyimpan lembaga bimbel dengan promosi berstatus 'aktif' ke daftar favoritnya?
--    Halaman/fitur    : Dashboard Siswa (dashboard-siswa.html - Bimbel Favorit Saya) & Dashboard Lembaga (dashboard-lembaga.html - Promosi)
--    Jumlah baris     : 6 baris
SELECT DISTINCT
    s.siswa_id,
    CONCAT(usr.first_name, ' ', usr.last_name) AS nama_siswa,
    usr.email,
    l.nama_lembaga
FROM user usr
JOIN siswa s
    ON usr.user_id = s.user_id
JOIN favorit f
    ON s.siswa_id = f.siswa_id
JOIN lembaga l
    ON f.lembaga_id = l.lembaga_id
WHERE l.lembaga_id IN (
    SELECT pr.lembaga_id
    FROM promosi pr
    WHERE pr.status = 'aktif'
)
ORDER BY nama_siswa ASC, l.nama_lembaga ASC;

-- 7. Pertanyaan bisnis: Untuk setiap lembaga terdaftar, siapa nama pemilik akunnya, bagaimana status verifikasinya, dan berapa total kunjungan profil (login vs anonim)?
--    Halaman/fitur    : Dashboard Lembaga (dashboard-lembaga.html - Statistik) & Dashboard Admin (dashboard-admin.html - Kelola Lembaga & Laporan)
--    Jumlah baris     : 7 baris
SELECT
    l.lembaga_id,
    l.nama_lembaga,
    CONCAT(usr.first_name, ' ', usr.last_name) AS nama_pemilik,
    l.status_verifikasi,
    COUNT(kp.kunjungan_id) AS total_kunjungan,
    COUNT(kp.siswa_id) AS kunjungan_siswa_login,
    COUNT(kp.kunjungan_id) - COUNT(kp.siswa_id) AS kunjungan_anonim
FROM lembaga l
JOIN user usr
    ON l.user_id = usr.user_id
LEFT JOIN kunjungan_profil kp
    ON l.lembaga_id = kp.lembaga_id
GROUP BY l.lembaga_id, l.nama_lembaga, usr.first_name, usr.last_name, l.status_verifikasi
ORDER BY total_kunjungan DESC, l.lembaga_id ASC;
