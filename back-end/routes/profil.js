const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../config/db');
const { requireAuth, requireSelf } = require('../middleware/auth');

router.use(requireAuth);

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `profil-${Date.now()}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error('Format file harus JPG, PNG, atau WEBP'), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 } // maks 2MB
});

// POST /api/profil/foto
router.post('/foto', upload.single('foto'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'File foto wajib diunggah' });
    }

    // user_id selalu diambil dari token login, bukan dari body
    const userId = req.user.user_id;
    const fotoUrl = `/uploads/${req.file.filename}`;

    const [result] = await db.query('UPDATE user SET foto_url = ? WHERE user_id = ?', [fotoUrl, userId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan' });
    }

    res.json({
      message: 'Foto profil berhasil diperbarui',
      foto_url: fotoUrl
    });
  } catch (err) {
    console.error(err);
    if (err.code === 'ER_BAD_FIELD_ERROR') {
      return res.status(500).json({ message: 'Kolom foto_url belum ada di database. Jalankan migrasi terlebih dahulu.' });
    }
    res.status(500).json({ message: 'Gagal menyimpan foto profil' });
  }
});

// GET /api/profil/siswa/:user_id - Ambil data profil siswa
router.get('/siswa/:user_id', requireSelf('user_id'), async (req, res) => {
  try {
    const { user_id } = req.params;
    const [rows] = await db.query(
      `SELECT u.user_id, u.first_name, u.last_name, u.email, u.foto_url, 
              s.siswa_id, s.no_telepon, s.kota, s.jenjang
       FROM user u
       LEFT JOIN siswa s ON u.user_id = s.user_id
       WHERE u.user_id = ?`,
      [user_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Data siswa tidak ditemukan' });
    }

    const user = rows[0];
    res.json({
      ...user,
      nama: [user.first_name, user.last_name].filter(Boolean).join(' ')
    });
  } catch (err) {
    console.error(err);
    if (err.code === 'ER_BAD_FIELD_ERROR') {
      return res.status(500).json({ message: 'Kolom foto_url belum ada di database. Jalankan migrasi terlebih dahulu.' });
    }
    res.status(500).json({ message: 'Gagal mengambil data profil siswa' });
  }
});

// PUT /api/profil/siswa/:user_id - Update data profil siswa
router.put('/siswa/:user_id', requireSelf('user_id'), async (req, res) => {
  let conn;
  try {
    const { user_id } = req.params;
    const { nama, no_telepon, kota, jenjang } = req.body;

    const [users] = await db.query('SELECT user_id FROM user WHERE user_id = ?', [user_id]);
    if (users.length === 0) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan' });
    }

    conn = await db.getConnection();
    await conn.beginTransaction();

    // 1. Pisahkan nama menjadi first_name & last_name lalu update tabel user
    if (nama) {
      const parts = nama.trim().split(' ');
      const firstName = parts[0] || '';
      const lastName = parts.slice(1).join(' ') || '';

      await conn.query(
        'UPDATE user SET first_name = ?, last_name = ? WHERE user_id = ?',
        [firstName, lastName, user_id]
      );
    }

    // 2. Cek apakah baris siswa sudah ada untuk user_id ini
    const [existing] = await conn.query('SELECT siswa_id FROM siswa WHERE user_id = ?', [user_id]);

    if (existing.length > 0) {
      await conn.query(
        'UPDATE siswa SET no_telepon = ?, kota = ?, jenjang = ? WHERE user_id = ?',
        [no_telepon || null, kota || null, jenjang || null, user_id]
      );
    } else {
      await conn.query(
        'INSERT INTO siswa (user_id, no_telepon, kota, jenjang) VALUES (?, ?, ?, ?)',
        [user_id, no_telepon || null, kota || null, jenjang || null]
      );
    }

    await conn.commit();

    res.json({
      message: 'Profil siswa berhasil diperbarui',
      data: { user_id, nama, no_telepon, kota, jenjang }
    });
  } catch (err) {
    if (conn) {
      try { await conn.rollback(); } catch (_) { /* ignore */ }
    }
    console.error(err);
    res.status(500).json({ message: 'Gagal memperbarui profil siswa' });
  } finally {
    if (conn) conn.release();
  }
});

module.exports = router;
