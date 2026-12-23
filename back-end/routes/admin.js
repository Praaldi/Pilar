const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/admin/stats - Ringkasan statistik untuk Dashboard Admin
router.get('/stats', async (req, res) => {
  try {
    const [totalUser] = await db.query('SELECT COUNT(*) AS total FROM user');
    const [totalLembaga] = await db.query('SELECT COUNT(*) AS total FROM lembaga');
    const [pendingLembaga] = await db.query(
      "SELECT COUNT(*) AS total FROM lembaga WHERE status_verifikasi = 'pending'"
    );
    const [totalPencarian] = await db.query('SELECT COUNT(*) AS total FROM riwayat_pencarian');

    const [roleDist] = await db.query(
      'SELECT role, COUNT(*) AS total FROM user GROUP BY role'
    );

    const [topKota] = await db.query(
      `SELECT kota, COUNT(*) AS total
       FROM lembaga
       WHERE kota IS NOT NULL AND kota != ''
       GROUP BY kota
       ORDER BY total DESC
       LIMIT 5`
    );

    res.json({
      total_user: totalUser[0].total,
      total_lembaga: totalLembaga[0].total,
      pending_lembaga: pendingLembaga[0].total,
      total_pencarian: totalPencarian[0].total,
      distribusi_role: roleDist,
      top_kota: topKota
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil statistik admin' });
  }
});

// GET /api/admin/lembaga - Ambil semua lembaga (opsional filter ?status=pending)
router.get('/lembaga', async (req, res) => {
  try {
    const { status } = req.query;
    let query = `SELECT l.*, u.email AS user_email
                 FROM lembaga l
                 LEFT JOIN user u ON l.user_id = u.user_id`;
    const params = [];

    if (status && ['pending', 'verified', 'rejected'].includes(status)) {
      query += ' WHERE l.status_verifikasi = ?';
      params.push(status);
    }

    query += ' ORDER BY l.lembaga_id DESC';
    const [rows] = await db.query(query, params);
    res.json({ data: rows, total: rows.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil data lembaga' });
  }
});

// PUT /api/admin/lembaga/:lembaga_id/verifikasi - Ubah status verifikasi lembaga
router.put('/lembaga/:lembaga_id/verifikasi', async (req, res) => {
  try {
    const { lembaga_id } = req.params;
    const { status_verifikasi } = req.body;

    if (!['pending', 'verified', 'rejected'].includes(status_verifikasi)) {
      return res.status(400).json({ message: 'Status verifikasi tidak valid' });
    }

    const verifiedAt = status_verifikasi === 'verified' ? new Date() : null;

    await db.query(
      'UPDATE lembaga SET status_verifikasi = ?, verified_at = ? WHERE lembaga_id = ?',
      [status_verifikasi, verifiedAt, lembaga_id]
    );

    res.json({
      message: `Status lembaga berhasil diubah menjadi ${status_verifikasi}`,
      status_verifikasi
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal memperbarui status verifikasi' });
  }
});

// DELETE /api/admin/lembaga/:lembaga_id - Hapus lembaga
router.delete('/lembaga/:lembaga_id', async (req, res) => {
  try {
    const { lembaga_id } = req.params;
    await db.query('DELETE FROM lembaga WHERE lembaga_id = ?', [lembaga_id]);
    res.json({ message: 'Lembaga berhasil dihapus' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menghapus lembaga' });
  }
});

// GET /api/admin/users - Ambil daftar seluruh pengguna
router.get('/users', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT user_id, nama, email, role, created_at FROM user ORDER BY user_id DESC'
    );
    res.json({ data: rows, total: rows.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil data pengguna' });
  }
});

// DELETE /api/admin/users/:user_id - Hapus pengguna
router.delete('/users/:user_id', async (req, res) => {
  try {
    const { user_id } = req.params;
    await db.query('DELETE FROM user WHERE user_id = ?', [user_id]);
    res.json({ message: 'Pengguna berhasil dihapus' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menghapus pengguna' });
  }
});

module.exports = router;