const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET semua lembaga (bisa filter kota & pencarian)
router.get('/', async (req, res) => {
  try {
    const { kota, q } = req.query;
    let query = `
      SELECT lembaga_id, nama_lembaga, kota, kecamatan, alamat_lengkap,
             no_telepon, email_lembaga, deskripsi, logo_url, status_verifikasi
      FROM lembaga
      WHERE 1=1
    `;
    const params = [];

    if (kota) {
      query += ' AND kota LIKE ?';
      params.push(`%${kota}%`);
    }
    if (q) {
      query += ' AND (nama_lembaga LIKE ? OR deskripsi LIKE ?)';
      params.push(`%${q}%`, `%${q}%`);
    }

    query += ' ORDER BY lembaga_id DESC';

    const [rows] = await db.query(query, params);
    res.json({
      total: rows.length,
      data: rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil data lembaga' });
  }
});

// GET foto galeri satu lembaga (dipakai halaman detail siswa)
router.get('/:id/foto', async (req, res) => {
  const lembagaId = Number(req.params.id);
  if (!Number.isInteger(lembagaId) || lembagaId <= 0) {
    return res.status(400).json({ message: 'ID lembaga tidak valid' });
  }

  try {
    const [lembagaRows] = await db.query('SELECT lembaga_id FROM lembaga WHERE lembaga_id = ?', [lembagaId]);
    if (lembagaRows.length === 0) {
      return res.status(404).json({ message: 'Lembaga tidak ditemukan' });
    }

    const [rows] = await db.query(
      `SELECT foto_id, lembaga_id, foto_url, created_at
       FROM lembaga_foto
       WHERE lembaga_id = ?
       ORDER BY foto_id ASC`,
      [lembagaId]
    );
    res.json({ total: rows.length, data: rows });
  } catch (err) {
    console.error(err);
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.status(500).json({ message: 'Tabel foto lembaga belum ada. Jalankan migrasi terlebih dahulu.' });
    }
    res.status(500).json({ message: 'Gagal mengambil foto lembaga' });
  }
});

module.exports = router;