const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Helper: ambil siswa_id dari user_id (auto-buat baris siswa jika belum ada)
async function getOrCreateSiswaId(userId) {
  const [rows] = await db.query('SELECT siswa_id FROM siswa WHERE user_id = ?', [userId]);
  if (rows.length > 0) return rows[0].siswa_id;

  const [result] = await db.query('INSERT INTO siswa (user_id) VALUES (?)', [userId]);
  return result.insertId;
}

// Helper: ambil perbandingan_id terbaru milik siswa (auto-buat jika belum ada)
async function getOrCreatePerbandinganId(siswaId) {
  const [rows] = await db.query(
    'SELECT perbandingan_id FROM perbandingan WHERE siswa_id = ? ORDER BY created_at DESC LIMIT 1',
    [siswaId]
  );
  if (rows.length > 0) return rows[0].perbandingan_id;

  const [result] = await db.query('INSERT INTO perbandingan (siswa_id) VALUES (?)', [siswaId]);
  return result.insertId;
}

// GET /api/perbandingan/:user_id - Ambil daftar bimbel yang sedang dibandingkan
router.get('/:user_id', async (req, res) => {
  try {
    const { user_id } = req.params;
    const siswaId = await getOrCreateSiswaId(user_id);
    const perbandinganId = await getOrCreatePerbandinganId(siswaId);

    const [rows] = await db.query(
      `SELECT pd.perbandingan_id, pd.lembaga_id,
              l.nama_lembaga, l.kota, l.kecamatan, l.alamat_lengkap,
              l.no_telepon, l.email_lembaga, l.deskripsi, l.status_verifikasi
       FROM perbandingan_detail pd
       INNER JOIN lembaga l ON pd.lembaga_id = l.lembaga_id
       WHERE pd.perbandingan_id = ?
       ORDER BY l.nama_lembaga ASC`,
      [perbandinganId]
    );

    res.json({ perbandingan_id: perbandinganId, data: rows, total: rows.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil data perbandingan' });
  }
});

// POST /api/perbandingan - Tambah bimbel ke daftar perbandingan (maks 5)
router.post('/', async (req, res) => {
  try {
    const { user_id, lembaga_id } = req.body;
    if (!user_id || !lembaga_id) {
      return res.status(400).json({ message: 'user_id dan lembaga_id wajib dikirim' });
    }

    const siswaId = await getOrCreateSiswaId(user_id);
    const perbandinganId = await getOrCreatePerbandinganId(siswaId);

    // Cek jumlah maksimal 5 bimbel
    const [countRows] = await db.query(
      'SELECT COUNT(*) AS total FROM perbandingan_detail WHERE perbandingan_id = ?',
      [perbandinganId]
    );
    const [existsRows] = await db.query(
      'SELECT 1 FROM perbandingan_detail WHERE perbandingan_id = ? AND lembaga_id = ?',
      [perbandinganId, lembaga_id]
    );

    if (existsRows.length === 0 && countRows[0].total >= 5) {
      return res.status(400).json({ message: 'Maksimal 5 bimbel dapat dibandingkan' });
    }

    await db.query(
      'INSERT IGNORE INTO perbandingan_detail (perbandingan_id, lembaga_id) VALUES (?, ?)',
      [perbandinganId, lembaga_id]
    );

    res.status(201).json({ message: 'Berhasil ditambahkan ke perbandingan' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menambahkan ke perbandingan' });
  }
});

// DELETE /api/perbandingan/:user_id/:lembaga_id - Hapus bimbel dari perbandingan
router.delete('/:user_id/:lembaga_id', async (req, res) => {
  try {
    const { user_id, lembaga_id } = req.params;
    const siswaId = await getOrCreateSiswaId(user_id);
    const perbandinganId = await getOrCreatePerbandinganId(siswaId);

    await db.query(
      'DELETE FROM perbandingan_detail WHERE perbandingan_id = ? AND lembaga_id = ?',
      [perbandinganId, lembaga_id]
    );

    res.json({ message: 'Berhasil dihapus dari perbandingan' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menghapus dari perbandingan' });
  }
});

module.exports = router;