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

module.exports = router;