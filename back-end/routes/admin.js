const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth, requireRole('admin'));

// GET /api/admin/stats - Ringkasan statistik untuk Dashboard Admin
router.get('/stats', async (req, res) => {
  try {
    const [totalUser] = await db.query('SELECT COUNT(*) AS total FROM user');
    const [totalLembaga] = await db.query('SELECT COUNT(*) AS total FROM lembaga');
    const [pendingLembaga] = await db.query(
      "SELECT COUNT(*) AS total FROM lembaga WHERE status_verifikasi = 'pending'"
    );
    const [totalPencarian] = await db.query('SELECT COUNT(*) AS total FROM riwayat_pencarian');
    const [pendingPembayaran] = await db.query(
      "SELECT COUNT(*) AS total FROM pembayaran_promosi WHERE status = 'menunggu'"
    );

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
      pending_pembayaran: pendingPembayaran[0].total,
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

    const [result] = await db.query(
      'UPDATE lembaga SET status_verifikasi = ?, verified_at = ? WHERE lembaga_id = ?',
      [status_verifikasi, verifiedAt, lembaga_id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Lembaga tidak ditemukan' });
    }

    res.json({
      message: `Status lembaga berhasil diubah menjadi ${status_verifikasi}`,
      status_verifikasi
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal memperbarui status verifikasi' });
  }
});

// DELETE /api/admin/lembaga/:lembaga_id - Hapus lembaga beserta akun login pemiliknya
router.delete('/lembaga/:lembaga_id', async (req, res) => {
  let conn;
  try {
    const { lembaga_id } = req.params;

    const [rows] = await db.query('SELECT user_id FROM lembaga WHERE lembaga_id = ?', [lembaga_id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Lembaga tidak ditemukan' });
    }

    // Menghapus user akan meng-cascade lembaga beserta data turunannya,
    // sehingga akun login pemilik lembaga tidak tertinggal sebagai akun yatim.
    conn = await db.getConnection();
    await conn.beginTransaction();
    await conn.query('DELETE FROM user WHERE user_id = ?', [rows[0].user_id]);
    await conn.commit();

    res.json({ message: 'Lembaga dan akun pemiliknya berhasil dihapus' });
  } catch (err) {
    if (conn) {
      try { await conn.rollback(); } catch (_) { /* ignore */ }
    }
    console.error(err);
    res.status(500).json({ message: 'Gagal menghapus lembaga' });
  } finally {
    if (conn) conn.release();
  }
});

// GET /api/admin/users - Ambil daftar seluruh pengguna
router.get('/users', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT user_id, CONCAT(first_name, ' ', last_name) AS nama, email, role, created_at
       FROM user
       ORDER BY user_id DESC`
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

    const [rows] = await db.query('SELECT role FROM user WHERE user_id = ?', [user_id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan' });
    }
    if (rows[0].role === 'admin') {
      return res.status(400).json({ message: 'Akun admin tidak dapat dihapus' });
    }

    await db.query('DELETE FROM user WHERE user_id = ?', [user_id]);
    res.json({ message: 'Pengguna berhasil dihapus' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menghapus pengguna' });
  }
});

// GET /api/admin/pembayaran-promosi - Daftar pembayaran promosi (opsional ?status=menunggu)
router.get('/pembayaran-promosi', async (req, res) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT pp.pembayaran_id, pp.promosi_id, pp.lembaga_id, pp.jumlah, pp.status,
             pp.bukti_url, pp.catatan_admin,
             DATE_FORMAT(pp.created_at, '%Y-%m-%d %H:%i:%s') AS dibuat_pada,
             DATE_FORMAT(pp.confirmed_at, '%Y-%m-%d %H:%i:%s') AS dikonfirmasi_pada,
             p.judul, p.deskripsi,
             DATE_FORMAT(p.tanggal_mulai, '%Y-%m-%d') AS tanggal_mulai,
             DATE_FORMAT(p.tanggal_akhir, '%Y-%m-%d') AS tanggal_akhir,
             p.status AS promo_status,
             l.nama_lembaga, l.kota,
             u.email AS email_lembaga
      FROM pembayaran_promosi pp
      INNER JOIN promosi p ON p.promosi_id = pp.promosi_id
      INNER JOIN lembaga l ON l.lembaga_id = pp.lembaga_id
      LEFT JOIN user u ON u.user_id = l.user_id
    `;
    const params = [];
    if (status && ['menunggu', 'lunas', 'ditolak'].includes(status)) {
      query += ' WHERE pp.status = ?';
      params.push(status);
    }
    query += ' ORDER BY pp.created_at DESC, pp.pembayaran_id DESC';

    const [rows] = await db.query(query, params);
    res.json({ data: rows, total: rows.length });
  } catch (err) {
    console.error(err);
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.status(500).json({ message: 'Tabel pembayaran promosi belum ada. Jalankan migrasi terlebih dahulu.' });
    }
    res.status(500).json({ message: 'Gagal mengambil data pembayaran promosi' });
  }
});

// PUT /api/admin/pembayaran-promosi/:id - Konfirmasi lunas atau tolak pembayaran promosi
router.put('/pembayaran-promosi/:id', async (req, res) => {
  let conn;
  try {
    const pembayaranId = Number(req.params.id);
    if (!Number.isInteger(pembayaranId) || pembayaranId <= 0) {
      return res.status(400).json({ message: 'ID pembayaran tidak valid' });
    }

    const aksi = req.body && req.body.aksi;
    if (!['lunas', 'tolak'].includes(aksi)) {
      return res.status(400).json({ message: 'Aksi harus lunas atau tolak' });
    }
    const catatan = req.body && typeof req.body.catatan === 'string' ? req.body.catatan.trim() : '';

    conn = await db.getConnection();
    await conn.beginTransaction();

    const [rows] = await conn.query(
      `SELECT pp.pembayaran_id, pp.promosi_id, pp.status, pp.bukti_url,
              DATE_FORMAT(p.tanggal_akhir, '%Y-%m-%d') AS tanggal_akhir,
              CURDATE() AS hari_ini, p.status AS promo_status
       FROM pembayaran_promosi pp
       INNER JOIN promosi p ON p.promosi_id = pp.promosi_id
       WHERE pp.pembayaran_id = ?
       FOR UPDATE`,
      [pembayaranId]
    );
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Pembayaran tidak ditemukan' });
    }
    const bayar = rows[0];
    if (bayar.status !== 'menunggu') {
      await conn.rollback();
      return res.status(400).json({ message: 'Pembayaran ini sudah diproses sebelumnya' });
    }

    if (aksi === 'lunas') {
      if (!bayar.bukti_url) {
        await conn.rollback();
        return res.status(400).json({ message: 'Lembaga belum mengunggah bukti pembayaran' });
      }

      await conn.query(
        `UPDATE pembayaran_promosi
         SET status = 'lunas', catatan_admin = ?, confirmed_at = NOW(), confirmed_by = ?
         WHERE pembayaran_id = ?`,
        [catatan || null, req.user.user_id, pembayaranId]
      );

      // Hitung status promo di sisi server memakai tanggal server agar konsisten.
      const [dateRows] = await conn.query(
        "SELECT DATE_FORMAT(tanggal_akhir, '%Y-%m-%d') AS akhir, DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS hari_ini FROM promosi WHERE promosi_id = ?",
        [bayar.promosi_id]
      );
      const promoStatus = dateRows[0].akhir < dateRows[0].hari_ini ? 'berakhir' : 'aktif';
      await conn.query(
        'UPDATE promosi SET status = ? WHERE promosi_id = ?',
        [promoStatus, bayar.promosi_id]
      );

      await conn.commit();
      return res.json({
        message: `Pembayaran dikonfirmasi lunas. Promosi berstatus ${promoStatus}.`,
        data: { pembayaran_id: pembayaranId, pembayaran_status: 'lunas', promo_status: promoStatus }
      });
    }

    // aksi === 'tolak'
    await conn.query(
      `UPDATE pembayaran_promosi
       SET status = 'ditolak', catatan_admin = ?, confirmed_at = NOW(), confirmed_by = ?
       WHERE pembayaran_id = ?`,
      [catatan || null, req.user.user_id, pembayaranId]
    );
    await conn.query("UPDATE promosi SET status = 'draft' WHERE promosi_id = ?", [bayar.promosi_id]);
    await conn.commit();
    res.json({
      message: 'Pembayaran promosi ditolak.',
      data: { pembayaran_id: pembayaranId, pembayaran_status: 'ditolak', promo_status: 'draft' }
    });
  } catch (err) {
    if (conn) {
      try { await conn.rollback(); } catch (_) { /* ignore */ }
    }
    console.error(err);
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.status(500).json({ message: 'Tabel pembayaran promosi belum ada. Jalankan migrasi terlebih dahulu.' });
    }
    res.status(500).json({ message: 'Gagal memproses pembayaran promosi' });
  } finally {
    if (conn) conn.release();
  }
});

module.exports = router;
