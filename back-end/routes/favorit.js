const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { requireAuth, requireSelf } = require('../middleware/auth');

router.use(requireAuth);

// Helper: ambil siswa_id dari user_id (auto-buat baris siswa jika belum ada)
async function getOrCreateSiswaId(userId) {
  const [rows] = await db.query('SELECT siswa_id FROM siswa WHERE user_id = ?', [userId]);
  if (rows.length > 0) return rows[0].siswa_id;

  const [result] = await db.query('INSERT INTO siswa (user_id) VALUES (?)', [userId]);
  return result.insertId;
}

// GET /api/favorit/:user_id - Ambil daftar bimbel favorit milik siswa
router.get('/:user_id', requireSelf('user_id'), async (req, res) => {
  try {
    const { user_id } = req.params;
    const siswaId = await getOrCreateSiswaId(user_id);

    const [rows] = await db.query(
      `SELECT f.favorit_id, f.lembaga_id, f.ditambahkan_at,
              l.nama_lembaga, l.kota, l.kecamatan, l.alamat_lengkap,
              l.no_telepon, l.email_lembaga, l.deskripsi, l.status_verifikasi,
              (SELECT COUNT(*) FROM promosi pr
               INNER JOIN pembayaran_promosi pp
                 ON pp.promosi_id = pr.promosi_id AND pp.status = 'lunas'
               WHERE pr.lembaga_id = l.lembaga_id
                 AND pr.status = 'aktif'
                 AND CURDATE() BETWEEN pr.tanggal_mulai AND pr.tanggal_akhir) AS promo_aktif
       FROM favorit f
       INNER JOIN lembaga l ON f.lembaga_id = l.lembaga_id
       WHERE f.siswa_id = ?
       ORDER BY f.ditambahkan_at DESC`,
      [siswaId]
    );

    res.json({ data: rows, total: rows.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil data favorit' });
  }
});

// POST /api/favorit - Tambah bimbel ke favorit
router.post('/', async (req, res) => {
  try {
    const { lembaga_id } = req.body;
    if (!lembaga_id) {
      return res.status(400).json({ message: 'lembaga_id wajib dikirim' });
    }

    // user_id selalu dari token; body user_id (jika ada) harus sama
    if (req.body.user_id && Number(req.body.user_id) !== Number(req.user.user_id)) {
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak boleh mengubah data pengguna lain.' });
    }
    const userId = req.user.user_id;
    const siswaId = await getOrCreateSiswaId(userId);

    // INSERT IGNORE agar tidak error jika sudah ada (uq_favorit)
    await db.query(
      'INSERT IGNORE INTO favorit (siswa_id, lembaga_id) VALUES (?, ?)',
      [siswaId, lembaga_id]
    );

    res.status(201).json({ message: 'Berhasil ditambahkan ke favorit' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menambahkan ke favorit' });
  }
});

// DELETE /api/favorit/:user_id/:lembaga_id - Hapus bimbel dari favorit
router.delete('/:user_id/:lembaga_id', requireSelf('user_id'), async (req, res) => {
  try {
    const { user_id, lembaga_id } = req.params;
    const siswaId = await getOrCreateSiswaId(user_id);

    await db.query(
      'DELETE FROM favorit WHERE siswa_id = ? AND lembaga_id = ?',
      [siswaId, lembaga_id]
    );

    res.json({ message: 'Berhasil dihapus dari favorit' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menghapus dari favorit' });
  }
});

module.exports = router;
