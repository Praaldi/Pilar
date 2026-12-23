const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { requireAuth, requireRole, requireSelf } = require('../middleware/auth');

router.use(requireAuth, requireRole('lembaga'));

// Helper: ambil lembaga_id dari user_id
async function getLembagaByUserId(userId) {
  const [rows] = await db.query('SELECT * FROM lembaga WHERE user_id = ? LIMIT 1', [userId]);
  return rows[0] || null;
}

// Pastikan user_id di body (jika dikirim) sama dengan pemilik token
function bodyUserMatches(req) {
  return !req.body.user_id || Number(req.body.user_id) === Number(req.user.user_id);
}

// ==========================================
// 1. PROFIL LEMBAGA
// ==========================================

// GET /api/lembaga-dashboard/profil/:user_id
router.get('/profil/:user_id', requireSelf('user_id'), async (req, res) => {
  try {
    const { user_id } = req.params;
    const lembaga = await getLembagaByUserId(user_id);

    if (!lembaga) {
      return res.status(404).json({ message: 'Data lembaga tidak ditemukan untuk akun ini' });
    }

    // Ambil statistik ringkas (jumlah favorit, mapel, promosi)
    const [favCount] = await db.query('SELECT COUNT(*) AS total FROM favorit WHERE lembaga_id = ?', [lembaga.lembaga_id]);
    const [mapelCount] = await db.query('SELECT COUNT(*) AS total FROM lembaga_mapel WHERE lembaga_id = ?', [lembaga.lembaga_id]);
    const [promoCount] = await db.query('SELECT COUNT(*) AS total FROM promosi WHERE lembaga_id = ?', [lembaga.lembaga_id]);

    res.json({
      data: lembaga,
      stats: {
        favorit: favCount[0].total,
        mapel: mapelCount[0].total,
        promosi: promoCount[0].total
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil profil lembaga' });
  }
});

// PUT /api/lembaga-dashboard/profil/:user_id
router.put('/profil/:user_id', requireSelf('user_id'), async (req, res) => {
  try {
    const { user_id } = req.params;
    const { nama_lembaga, kota, kecamatan, alamat_lengkap, no_telepon, email_lembaga, deskripsi } = req.body;

    if (!nama_lembaga || !nama_lembaga.trim()) {
      return res.status(400).json({ message: 'Nama lembaga tidak boleh kosong' });
    }
    const kotaFinal = (kota || '').trim() || 'Belum diisi';

    const existing = await getLembagaByUserId(user_id);
    if (existing) {
      await db.query(
        `UPDATE lembaga 
         SET nama_lembaga = ?, kota = ?, kecamatan = ?, alamat_lengkap = ?, 
             no_telepon = ?, email_lembaga = ?, deskripsi = ?
         WHERE user_id = ?`,
        [nama_lembaga, kotaFinal, kecamatan || null, alamat_lengkap || null, no_telepon || null, email_lembaga || null, deskripsi || null, user_id]
      );
    } else {
      await db.query(
        `INSERT INTO lembaga (user_id, nama_lembaga, kota, kecamatan, alamat_lengkap, no_telepon, email_lembaga, deskripsi)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [user_id, nama_lembaga, kotaFinal, kecamatan || null, alamat_lengkap || null, no_telepon || null, email_lembaga || null, deskripsi || null]
      );
    }

    res.json({ message: 'Profil lembaga berhasil diperbarui' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal memperbarui profil lembaga' });
  }
});

// ==========================================
// 2. MATA PELAJARAN & HARGA (lembaga_mapel)
// ==========================================

// GET /api/lembaga-dashboard/mapel-master - Semua daftar mata_pelajaran
router.get('/mapel-master', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM mata_pelajaran ORDER BY nama_mapel ASC');
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil daftar mata pelajaran' });
  }
});

// GET /api/lembaga-dashboard/mapel/:user_id
router.get('/mapel/:user_id', requireSelf('user_id'), async (req, res) => {
  try {
    const lembaga = await getLembagaByUserId(req.params.user_id);
    if (!lembaga) return res.json({ data: [] });

    const [rows] = await db.query(
      `SELECT lm.lembaga_id, lm.mapel_id, lm.harga_per_bulan, mp.nama_mapel
       FROM lembaga_mapel lm
       INNER JOIN mata_pelajaran mp ON lm.mapel_id = mp.mapel_id
       WHERE lm.lembaga_id = ?
       ORDER BY mp.nama_mapel ASC`,
      [lembaga.lembaga_id]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil mata pelajaran lembaga' });
  }
});

// POST /api/lembaga-dashboard/mapel
router.post('/mapel', async (req, res) => {
  try {
    if (!bodyUserMatches(req)) {
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak boleh mengubah data lembaga lain.' });
    }
    const { mapel_id, harga_per_bulan } = req.body;
    if (!mapel_id) {
      return res.status(400).json({ message: 'mapel_id wajib dikirim' });
    }

    const lembaga = await getLembagaByUserId(req.user.user_id);
    if (!lembaga) return res.status(404).json({ message: 'Lembaga tidak ditemukan' });

    await db.query(
      `INSERT INTO lembaga_mapel (lembaga_id, mapel_id, harga_per_bulan)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE harga_per_bulan = VALUES(harga_per_bulan)`,
      [lembaga.lembaga_id, mapel_id, harga_per_bulan || 0]
    );
    res.status(201).json({ message: 'Mata pelajaran berhasil disimpan' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menyimpan mata pelajaran' });
  }
});

// DELETE /api/lembaga-dashboard/mapel/:user_id/:mapel_id
router.delete('/mapel/:user_id/:mapel_id', requireSelf('user_id'), async (req, res) => {
  try {
    const lembaga = await getLembagaByUserId(req.params.user_id);
    if (!lembaga) return res.status(404).json({ message: 'Lembaga tidak ditemukan' });

    await db.query(
      'DELETE FROM lembaga_mapel WHERE lembaga_id = ? AND mapel_id = ?',
      [lembaga.lembaga_id, req.params.mapel_id]
    );
    res.json({ message: 'Mata pelajaran berhasil dihapus' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menghapus mata pelajaran' });
  }
});

// ==========================================
// 3. PROMOSI (tabel promosi)
// ==========================================

// GET /api/lembaga-dashboard/promosi/:user_id
router.get('/promosi/:user_id', requireSelf('user_id'), async (req, res) => {
  try {
    const lembaga = await getLembagaByUserId(req.params.user_id);
    if (!lembaga) return res.json({ data: [] });

    const [rows] = await db.query(
      'SELECT * FROM promosi WHERE lembaga_id = ? ORDER BY tanggal_mulai DESC',
      [lembaga.lembaga_id]
    );
    res.json({ data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil daftar promosi' });
  }
});

// POST /api/lembaga-dashboard/promosi
router.post('/promosi', async (req, res) => {
  try {
    if (!bodyUserMatches(req)) {
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak boleh mengubah data lembaga lain.' });
    }
    const { judul, deskripsi, tanggal_mulai, tanggal_akhir, status } = req.body;
    if (!judul || !tanggal_mulai || !tanggal_akhir) {
      return res.status(400).json({ message: 'Judul, tanggal mulai, dan tanggal akhir wajib diisi' });
    }

    const lembaga = await getLembagaByUserId(req.user.user_id);
    if (!lembaga) return res.status(404).json({ message: 'Lembaga tidak ditemukan' });

    await db.query(
      `INSERT INTO promosi (lembaga_id, judul, deskripsi, tanggal_mulai, tanggal_akhir, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [lembaga.lembaga_id, judul, deskripsi || null, tanggal_mulai, tanggal_akhir, status || 'draft']
    );
    res.status(201).json({ message: 'Promosi berhasil ditambahkan' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menambahkan promosi' });
  }
});

// DELETE /api/lembaga-dashboard/promosi/:user_id/:promosi_id
router.delete('/promosi/:user_id/:promosi_id', requireSelf('user_id'), async (req, res) => {
  try {
    const lembaga = await getLembagaByUserId(req.params.user_id);
    if (!lembaga) return res.status(404).json({ message: 'Lembaga tidak ditemukan' });

    await db.query(
      'DELETE FROM promosi WHERE lembaga_id = ? AND promosi_id = ?',
      [lembaga.lembaga_id, req.params.promosi_id]
    );
    res.json({ message: 'Promosi berhasil dihapus' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menghapus promosi' });
  }
});

module.exports = router;
