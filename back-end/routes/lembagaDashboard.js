const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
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
// 3. PROMOSI (tabel promosi + pembayaran_promosi)
// ==========================================

const PROMO_STATUSES = ['draft', 'aktif', 'berakhir'];
const BIAYA_PROMOSI = 100000;
const MAKS_HARI_PROMOSI = 7;
const INFO_PEMBAYARAN = {
  biaya: BIAYA_PROMOSI,
  bank: 'BCA',
  nomor_rekening: '1234567890',
  atas_nama: 'PILAR',
  catatan: 'Transfer tepat Rp 100.000, lalu unggah bukti pembayaran. Promosi tampil setelah admin mengonfirmasi pembayaran.'
};

const paymentDir = path.join(__dirname, '..', 'uploads', 'pembayaran');
fs.mkdirSync(paymentDir, { recursive: true });

const paymentExtensions = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};

const paymentStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, paymentDir),
  filename: (req, file, cb) => {
    const suffix = crypto.randomBytes(6).toString('hex');
    cb(null, `bayar-${req.user.user_id}-${Date.now()}-${suffix}${paymentExtensions[file.mimetype]}`);
  }
});

const paymentUpload = multer({
  storage: paymentStorage,
  fileFilter: (req, file, cb) => {
    if (paymentExtensions[file.mimetype]) cb(null, true);
    else cb(new Error('Format bukti pembayaran harus JPG, PNG, atau WEBP'), false);
  },
  limits: { fileSize: 5 * 1024 * 1024, files: 1 }
});

function uploadPaymentProof(req, res, next) {
  paymentUpload.single('bukti')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'Ukuran bukti pembayaran maksimal 5MB' });
    }
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ message: `Gagal mengunggah bukti pembayaran: ${err.message}` });
    }
    return res.status(400).json({ message: err.message || 'Gagal mengunggah bukti pembayaran' });
  });
}

function removePaymentFile(fileUrl) {
  if (!fileUrl) return;
  fs.unlink(path.join(paymentDir, path.basename(fileUrl)), (err) => {
    if (err && err.code !== 'ENOENT') console.warn('Gagal menghapus file bukti pembayaran:', err.message);
  });
}

function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function parsePromoBody(body) {
  const judul = typeof body.judul === 'string' ? body.judul.trim() : '';
  const deskripsi = typeof body.deskripsi === 'string' ? body.deskripsi.trim() : '';
  const tanggalMulai = typeof body.tanggal_mulai === 'string' ? body.tanggal_mulai.trim() : '';
  const tanggalAkhir = typeof body.tanggal_akhir === 'string' ? body.tanggal_akhir.trim() : '';
  const status = typeof body.status === 'string' && body.status.trim() ? body.status.trim() : 'draft';

  if (!judul) return { error: 'Judul promosi wajib diisi' };
  if (judul.length > 150) return { error: 'Judul promosi maksimal 150 karakter' };
  if (!isValidDateString(tanggalMulai) || !isValidDateString(tanggalAkhir)) {
    return { error: 'Tanggal mulai dan tanggal akhir harus berupa tanggal yang valid' };
  }
  if (tanggalAkhir < tanggalMulai) {
    return { error: 'Tanggal akhir tidak boleh lebih awal dari tanggal mulai' };
  }
  const selisihHari = Math.round(
    (Date.parse(`${tanggalAkhir}T00:00:00Z`) - Date.parse(`${tanggalMulai}T00:00:00Z`)) / 86400000
  );
  if (selisihHari > MAKS_HARI_PROMOSI - 1) {
    return { error: `Masa berlaku promosi maksimal ${MAKS_HARI_PROMOSI} hari` };
  }
  if (!PROMO_STATUSES.includes(status)) {
    return { error: 'Status promosi harus draft, aktif, atau berakhir' };
  }

  return {
    data: {
      judul,
      deskripsi: deskripsi || null,
      tanggal_mulai: tanggalMulai,
      tanggal_akhir: tanggalAkhir,
      status
    }
  };
}

// GET /api/lembaga-dashboard/promosi/:user_id
router.get('/promosi/:user_id', requireSelf('user_id'), async (req, res) => {
  try {
    const lembaga = await getLembagaByUserId(req.params.user_id);
    if (!lembaga) {
      return res.json({ data: [], biaya_promosi: BIAYA_PROMOSI, info_pembayaran: INFO_PEMBAYARAN });
    }

    const [rows] = await db.query(
      `SELECT p.promosi_id, p.lembaga_id, p.judul, p.deskripsi,
              DATE_FORMAT(p.tanggal_mulai, '%Y-%m-%d') AS tanggal_mulai,
              DATE_FORMAT(p.tanggal_akhir, '%Y-%m-%d') AS tanggal_akhir,
              p.status,
              pp.pembayaran_id, pp.jumlah, pp.status AS pembayaran_status,
              pp.bukti_url, pp.catatan_admin,
              DATE_FORMAT(pp.created_at, '%Y-%m-%d %H:%i:%s') AS pembayaran_dibuat,
              DATE_FORMAT(pp.confirmed_at, '%Y-%m-%d %H:%i:%s') AS pembayaran_dikonfirmasi
       FROM promosi p
       LEFT JOIN pembayaran_promosi pp ON pp.promosi_id = p.promosi_id
       WHERE p.lembaga_id = ?
       ORDER BY p.tanggal_mulai DESC, p.promosi_id DESC`,
      [lembaga.lembaga_id]
    );
    res.json({ data: rows, biaya_promosi: BIAYA_PROMOSI, info_pembayaran: INFO_PEMBAYARAN });
  } catch (err) {
    console.error(err);
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.status(500).json({ message: 'Tabel pembayaran promosi belum ada. Jalankan migrasi terlebih dahulu.' });
    }
    res.status(500).json({ message: 'Gagal mengambil daftar promosi' });
  }
});

// POST /api/lembaga-dashboard/promosi
router.post('/promosi', async (req, res) => {
  let conn;
  try {
    if (!bodyUserMatches(req)) {
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak boleh mengubah data lembaga lain.' });
    }
    const parsed = parsePromoBody(req.body || {});
    if (parsed.error) return res.status(400).json({ message: parsed.error });

    const lembaga = await getLembagaByUserId(req.user.user_id);
    if (!lembaga) return res.status(404).json({ message: 'Lembaga tidak ditemukan' });

    const p = parsed.data;
    conn = await db.getConnection();
    await conn.beginTransaction();

    // Promosi baru selalu mulai sebagai draft; admin mengaktifkan setelah pembayaran lunas.
    const [promoResult] = await conn.query(
      `INSERT INTO promosi (lembaga_id, judul, deskripsi, tanggal_mulai, tanggal_akhir, status)
       VALUES (?, ?, ?, ?, ?, 'draft')`,
      [lembaga.lembaga_id, p.judul, p.deskripsi, p.tanggal_mulai, p.tanggal_akhir]
    );
    const promoId = promoResult.insertId;

    const [payResult] = await conn.query(
      `INSERT INTO pembayaran_promosi (promosi_id, lembaga_id, jumlah, status)
       VALUES (?, ?, ?, 'menunggu')`,
      [promoId, lembaga.lembaga_id, BIAYA_PROMOSI]
    );

    await conn.commit();

    res.status(201).json({
      message: 'Promosi berhasil dibuat. Silakan lakukan pembayaran Rp 100.000 dan unggah bukti pembayaran.',
      data: {
        promosi_id: promoId,
        lembaga_id: lembaga.lembaga_id,
        ...p,
        status: 'draft',
        pembayaran_id: payResult.insertId,
        jumlah: BIAYA_PROMOSI,
        pembayaran_status: 'menunggu',
        bukti_url: null,
        catatan_admin: null
      },
      info_pembayaran: INFO_PEMBAYARAN
    });
  } catch (err) {
    if (conn) {
      try { await conn.rollback(); } catch (_) { /* ignore */ }
    }
    console.error(err);
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.status(500).json({ message: 'Tabel pembayaran promosi belum ada. Jalankan migrasi terlebih dahulu.' });
    }
    res.status(500).json({ message: 'Gagal menambahkan promosi' });
  } finally {
    if (conn) conn.release();
  }
});

// PUT /api/lembaga-dashboard/promosi/:user_id/:promosi_id
router.put('/promosi/:user_id/:promosi_id', requireSelf('user_id'), async (req, res) => {
  try {
    if (!bodyUserMatches(req)) {
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak boleh mengubah data lembaga lain.' });
    }
    const promoId = Number(req.params.promosi_id);
    if (!Number.isInteger(promoId) || promoId <= 0) {
      return res.status(400).json({ message: 'ID promosi tidak valid' });
    }
    const parsed = parsePromoBody(req.body || {});
    if (parsed.error) return res.status(400).json({ message: parsed.error });

    const lembaga = await getLembagaByUserId(req.params.user_id);
    if (!lembaga) return res.status(404).json({ message: 'Lembaga tidak ditemukan' });

    const [existsRows] = await db.query(
      `SELECT p.promosi_id, pp.status AS pembayaran_status
       FROM promosi p
       LEFT JOIN pembayaran_promosi pp ON pp.promosi_id = p.promosi_id
       WHERE p.lembaga_id = ? AND p.promosi_id = ?`,
      [lembaga.lembaga_id, promoId]
    );
    if (existsRows.length === 0) {
      return res.status(404).json({ message: 'Promosi tidak ditemukan' });
    }

    const p = parsed.data;
    const lunas = existsRows[0].pembayaran_status === 'lunas';
    const statusFinal = lunas ? p.status : 'draft';

    await db.query(
      `UPDATE promosi
       SET judul = ?, deskripsi = ?, tanggal_mulai = ?, tanggal_akhir = ?, status = ?
       WHERE lembaga_id = ? AND promosi_id = ?`,
      [p.judul, p.deskripsi, p.tanggal_mulai, p.tanggal_akhir, statusFinal, lembaga.lembaga_id, promoId]
    );

    res.json({
      message: 'Promosi berhasil diperbarui',
      data: {
        promosi_id: promoId,
        lembaga_id: lembaga.lembaga_id,
        ...p,
        status: statusFinal,
        pembayaran_status: existsRows[0].pembayaran_status
      }
    });
  } catch (err) {
    console.error(err);
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.status(500).json({ message: 'Tabel pembayaran promosi belum ada. Jalankan migrasi terlebih dahulu.' });
    }
    res.status(500).json({ message: 'Gagal memperbarui promosi' });
  }
});

// POST /api/lembaga-dashboard/promosi/:user_id/:promosi_id/bukti-bayar
router.post('/promosi/:user_id/:promosi_id/bukti-bayar', requireSelf('user_id'), uploadPaymentProof, async (req, res) => {
  const cleanup = () => { if (req.file) removePaymentFile(`/uploads/pembayaran/${req.file.filename}`); };

  try {
    if (!req.file) {
      return res.status(400).json({ message: 'File bukti pembayaran wajib dipilih' });
    }
    const promoId = Number(req.params.promosi_id);
    if (!Number.isInteger(promoId) || promoId <= 0) {
      cleanup();
      return res.status(400).json({ message: 'ID promosi tidak valid' });
    }

    const lembaga = await getLembagaByUserId(req.params.user_id);
    if (!lembaga) {
      cleanup();
      return res.status(404).json({ message: 'Lembaga tidak ditemukan' });
    }

    const [rows] = await db.query(
      `SELECT p.promosi_id, pp.pembayaran_id, pp.status AS pembayaran_status, pp.bukti_url
       FROM promosi p
       LEFT JOIN pembayaran_promosi pp ON pp.promosi_id = p.promosi_id
       WHERE p.promosi_id = ? AND p.lembaga_id = ?`,
      [promoId, lembaga.lembaga_id]
    );
    if (rows.length === 0) {
      cleanup();
      return res.status(404).json({ message: 'Promosi tidak ditemukan' });
    }

    const existing = rows[0];
    if (existing.pembayaran_status === 'lunas') {
      cleanup();
      return res.status(400).json({ message: 'Pembayaran promosi ini sudah lunas dan tidak dapat diubah' });
    }

    let pembayaranId = existing.pembayaran_id;
    if (!pembayaranId) {
      const [ins] = await db.query(
        `INSERT INTO pembayaran_promosi (promosi_id, lembaga_id, jumlah, status)
         VALUES (?, ?, ?, 'menunggu')`,
        [promoId, lembaga.lembaga_id, BIAYA_PROMOSI]
      );
      pembayaranId = ins.insertId;
    }

    const buktiUrl = `/uploads/pembayaran/${req.file.filename}`;
    await db.query(
      `UPDATE pembayaran_promosi
       SET bukti_url = ?, status = 'menunggu', catatan_admin = NULL, confirmed_at = NULL, confirmed_by = NULL
       WHERE pembayaran_id = ?`,
      [buktiUrl, pembayaranId]
    );

    if (existing.bukti_url && existing.bukti_url !== buktiUrl) {
      removePaymentFile(existing.bukti_url);
    }

    res.json({
      message: 'Bukti pembayaran berhasil diunggah. Menunggu konfirmasi admin.',
      data: {
        promosi_id: promoId,
        pembayaran_id: pembayaranId,
        bukti_url: buktiUrl,
        pembayaran_status: 'menunggu',
        jumlah: BIAYA_PROMOSI
      }
    });
  } catch (err) {
    cleanup();
    console.error(err);
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.status(500).json({ message: 'Tabel pembayaran promosi belum ada. Jalankan migrasi terlebih dahulu.' });
    }
    res.status(500).json({ message: 'Gagal mengunggah bukti pembayaran' });
  }
});

// DELETE /api/lembaga-dashboard/promosi/:user_id/:promosi_id
router.delete('/promosi/:user_id/:promosi_id', requireSelf('user_id'), async (req, res) => {
  try {
    const promoId = Number(req.params.promosi_id);
    if (!Number.isInteger(promoId) || promoId <= 0) {
      return res.status(400).json({ message: 'ID promosi tidak valid' });
    }

    const lembaga = await getLembagaByUserId(req.params.user_id);
    if (!lembaga) return res.status(404).json({ message: 'Lembaga tidak ditemukan' });

    const [rows] = await db.query(
      `SELECT p.promosi_id, pp.bukti_url
       FROM promosi p
       LEFT JOIN pembayaran_promosi pp ON pp.promosi_id = p.promosi_id
       WHERE p.lembaga_id = ? AND p.promosi_id = ?`,
      [lembaga.lembaga_id, promoId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Promosi tidak ditemukan' });
    }

    await db.query(
      'DELETE FROM promosi WHERE lembaga_id = ? AND promosi_id = ?',
      [lembaga.lembaga_id, promoId]
    );
    removePaymentFile(rows[0].bukti_url);

    res.json({ message: 'Promosi berhasil dihapus' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menghapus promosi' });
  }
});

// ==========================================
// 4. GALERI FOTO LEMBAGA (tabel lembaga_foto)
// ==========================================

const MAX_FOTO = 8;
const galleryDir = path.join(__dirname, '..', 'uploads', 'lembaga');
fs.mkdirSync(galleryDir, { recursive: true });

const galleryExtensions = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};

const galleryStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, galleryDir),
  filename: (req, file, cb) => {
    const suffix = crypto.randomBytes(6).toString('hex');
    cb(null, `lembaga-${req.user.user_id}-${Date.now()}-${suffix}${galleryExtensions[file.mimetype]}`);
  }
});

const galleryUpload = multer({
  storage: galleryStorage,
  fileFilter: (req, file, cb) => {
    if (galleryExtensions[file.mimetype]) cb(null, true);
    else cb(new Error('Format file harus JPG, PNG, atau WEBP'), false);
  },
  limits: { fileSize: 5 * 1024 * 1024, files: 1 } // maks 5MB
});

function uploadGalleryFoto(req, res, next) {
  galleryUpload.single('foto')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'Ukuran foto maksimal 5MB' });
    }
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ message: `Gagal mengunggah foto: ${err.message}` });
    }
    return res.status(400).json({ message: err.message || 'Gagal mengunggah foto' });
  });
}

function removeGalleryFile(filePath) {
  if (!filePath) return;
  fs.unlink(filePath, (err) => {
    if (err && err.code !== 'ENOENT') console.warn('Gagal menghapus file galeri:', err.message);
  });
}

// GET /api/lembaga-dashboard/foto/:user_id
router.get('/foto/:user_id', requireSelf('user_id'), async (req, res) => {
  try {
    const lembaga = await getLembagaByUserId(req.params.user_id);
    if (!lembaga) return res.json({ data: [], max: MAX_FOTO });

    const [rows] = await db.query(
      `SELECT foto_id, lembaga_id, foto_url, created_at
       FROM lembaga_foto
       WHERE lembaga_id = ?
       ORDER BY foto_id ASC`,
      [lembaga.lembaga_id]
    );
    res.json({ data: rows, max: MAX_FOTO });
  } catch (err) {
    console.error(err);
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.status(500).json({ message: 'Tabel foto lembaga belum ada. Jalankan migrasi terlebih dahulu.' });
    }
    res.status(500).json({ message: 'Gagal mengambil foto lembaga' });
  }
});

// POST /api/lembaga-dashboard/foto
router.post('/foto', uploadGalleryFoto, async (req, res) => {
  const cleanup = () => { if (req.file) removeGalleryFile(req.file.path); };

  try {
    if (!req.file) {
      return res.status(400).json({ message: 'File foto wajib dipilih' });
    }
    if (!bodyUserMatches(req)) {
      cleanup();
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak boleh mengubah data lembaga lain.' });
    }

    const lembaga = await getLembagaByUserId(req.user.user_id);
    if (!lembaga) {
      cleanup();
      return res.status(404).json({ message: 'Lembaga tidak ditemukan' });
    }

    const [countRows] = await db.query(
      'SELECT COUNT(*) AS total FROM lembaga_foto WHERE lembaga_id = ?',
      [lembaga.lembaga_id]
    );
    if (Number(countRows[0].total) >= MAX_FOTO) {
      cleanup();
      return res.status(400).json({ message: `Maksimal ${MAX_FOTO} foto untuk galeri lembaga` });
    }

    const fotoUrl = `/uploads/lembaga/${req.file.filename}`;
    const [result] = await db.query(
      'INSERT INTO lembaga_foto (lembaga_id, foto_url) VALUES (?, ?)',
      [lembaga.lembaga_id, fotoUrl]
    );

    res.status(201).json({
      message: 'Foto berhasil diunggah',
      data: {
        foto_id: result.insertId,
        lembaga_id: lembaga.lembaga_id,
        foto_url: fotoUrl
      }
    });
  } catch (err) {
    cleanup();
    console.error(err);
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.status(500).json({ message: 'Tabel foto lembaga belum ada. Jalankan migrasi terlebih dahulu.' });
    }
    res.status(500).json({ message: 'Gagal mengunggah foto lembaga' });
  }
});

// DELETE /api/lembaga-dashboard/foto/:user_id/:foto_id
router.delete('/foto/:user_id/:foto_id', requireSelf('user_id'), async (req, res) => {
  const fotoId = Number(req.params.foto_id);
  if (!Number.isInteger(fotoId) || fotoId <= 0) {
    return res.status(400).json({ message: 'ID foto tidak valid' });
  }

  try {
    const lembaga = await getLembagaByUserId(req.params.user_id);
    if (!lembaga) return res.status(404).json({ message: 'Lembaga tidak ditemukan' });

    const [rows] = await db.query(
      'SELECT foto_url FROM lembaga_foto WHERE foto_id = ? AND lembaga_id = ?',
      [fotoId, lembaga.lembaga_id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Foto tidak ditemukan' });
    }

    await db.query(
      'DELETE FROM lembaga_foto WHERE foto_id = ? AND lembaga_id = ?',
      [fotoId, lembaga.lembaga_id]
    );
    removeGalleryFile(path.join(galleryDir, path.basename(rows[0].foto_url)));

    res.json({ message: 'Foto berhasil dihapus' });
  } catch (err) {
    console.error(err);
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.status(500).json({ message: 'Tabel foto lembaga belum ada. Jalankan migrasi terlebih dahulu.' });
    }
    res.status(500).json({ message: 'Gagal menghapus foto lembaga' });
  }
});

// ==========================================
// 5. ULASAN & RATING LEMBAGA (tabel ulasan)
// ==========================================

// GET /api/lembaga-dashboard/ulasan/:user_id
router.get('/ulasan/:user_id', requireSelf('user_id'), async (req, res) => {
  try {
    const lembaga = await getLembagaByUserId(req.params.user_id);
    if (!lembaga) {
      return res.json({
        summary: { total: 0, rata_rating: 0, distribusi: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } },
        data: []
      });
    }

    const [rows] = await db.query(
      `SELECT u.ulasan_id, u.rating, u.komentar, u.created_at,
              TRIM(CONCAT(us.first_name, ' ', us.last_name)) AS nama
       FROM ulasan u
       INNER JOIN siswa s ON s.siswa_id = u.siswa_id
       INNER JOIN user us ON us.user_id = s.user_id
       WHERE u.lembaga_id = ?
       ORDER BY u.created_at DESC, u.ulasan_id DESC`,
      [lembaga.lembaga_id]
    );

    const distribusi = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let totalRating = 0;
    const data = rows.map((row) => {
      const rating = Number(row.rating);
      totalRating += rating;
      if (distribusi[rating] !== undefined) distribusi[rating]++;
      return { ...row, rating };
    });
    const total = rows.length;

    res.json({
      summary: {
        total,
        rata_rating: total ? Number((totalRating / total).toFixed(2)) : 0,
        distribusi
      },
      data
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil ulasan lembaga' });
  }
});

module.exports = router;
