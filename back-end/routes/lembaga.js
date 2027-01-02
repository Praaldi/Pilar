const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');

async function findSiswaIdByUserId(userId) {
  const [rows] = await db.query('SELECT siswa_id FROM siswa WHERE user_id = ? LIMIT 1', [userId]);
  return rows.length ? rows[0].siswa_id : null;
}

function parseUlasanBody(body) {
  const rating = Number(body && body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { error: 'Rating harus berupa angka 1 sampai 5' };
  }
  const komentar = body && typeof body.komentar === 'string' ? body.komentar.trim() : '';
  if (komentar.length > 1000) {
    return { error: 'Komentar maksimal 1000 karakter' };
  }
  return { rating, komentar: komentar || null };
}

// GET semua lembaga (bisa filter kota & pencarian)
router.get('/', async (req, res) => {
  try {
    const { kota, q } = req.query;
    let query = `
      SELECT lembaga_id, nama_lembaga, kota, kecamatan, alamat_lengkap,
             no_telepon, email_lembaga, deskripsi, logo_url, status_verifikasi,
             (SELECT COUNT(*) FROM promosi pr
              INNER JOIN pembayaran_promosi pp
                ON pp.promosi_id = pr.promosi_id AND pp.status = 'lunas'
              WHERE pr.lembaga_id = lembaga.lembaga_id
                AND pr.status = 'aktif'
                AND CURDATE() BETWEEN pr.tanggal_mulai AND pr.tanggal_akhir) AS promo_aktif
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

const PROMO_AKTIF_SELECT = `
  SELECT p.promosi_id, p.lembaga_id, p.judul, p.deskripsi,
         DATE_FORMAT(p.tanggal_mulai, '%Y-%m-%d') AS tanggal_mulai,
         DATE_FORMAT(p.tanggal_akhir, '%Y-%m-%d') AS tanggal_akhir,
         l.nama_lembaga, l.kota
  FROM promosi p
  INNER JOIN lembaga l ON l.lembaga_id = p.lembaga_id
  INNER JOIN pembayaran_promosi pp
    ON pp.promosi_id = p.promosi_id AND pp.status = 'lunas'
  WHERE p.status = 'aktif'
    AND CURDATE() BETWEEN p.tanggal_mulai AND p.tanggal_akhir
`;

// GET semua promosi aktif (dipakai halaman publik)
router.get('/promosi-aktif', async (req, res) => {
  try {
    const [rows] = await db.query(
      `${PROMO_AKTIF_SELECT}
       ORDER BY p.tanggal_akhir ASC, p.promosi_id DESC
       LIMIT 12`
    );
    res.json({ total: rows.length, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil daftar promosi aktif' });
  }
});

// GET promosi aktif satu lembaga (dipakai detail lembaga oleh siswa)
router.get('/:id/promosi', async (req, res) => {
  const lembagaId = Number(req.params.id);
  if (!Number.isInteger(lembagaId) || lembagaId <= 0) {
    return res.status(400).json({ message: 'ID lembaga tidak valid' });
  }

  try {
    const [rows] = await db.query(
      `${PROMO_AKTIF_SELECT}
       AND p.lembaga_id = ?
       ORDER BY p.tanggal_akhir ASC, p.promosi_id DESC`,
      [lembagaId]
    );
    res.json({ total: rows.length, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil promosi lembaga' });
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

// GET ulasan satu lembaga (dipakai detail lembaga oleh siswa)
router.get('/:id/ulasan', requireAuth, async (req, res) => {
  const lembagaId = Number(req.params.id);
  if (!Number.isInteger(lembagaId) || lembagaId <= 0) {
    return res.status(400).json({ message: 'ID lembaga tidak valid' });
  }

  try {
    const [lembagaRows] = await db.query('SELECT lembaga_id FROM lembaga WHERE lembaga_id = ?', [lembagaId]);
    if (lembagaRows.length === 0) {
      return res.status(404).json({ message: 'Lembaga tidak ditemukan' });
    }

    const siswaId = await findSiswaIdByUserId(req.user.user_id);
    const [rows] = await db.query(
      `SELECT u.ulasan_id, u.siswa_id, u.rating, u.komentar, u.created_at,
              TRIM(CONCAT(us.first_name, ' ', us.last_name)) AS nama
       FROM ulasan u
       INNER JOIN siswa s ON s.siswa_id = u.siswa_id
       INNER JOIN user us ON us.user_id = s.user_id
       WHERE u.lembaga_id = ?
       ORDER BY u.created_at DESC, u.ulasan_id DESC`,
      [lembagaId]
    );

    const data = rows.map(({ siswa_id, ...row }) => ({
      ...row,
      rating: Number(row.rating),
      is_mine: siswaId !== null && Number(siswa_id) === Number(siswaId)
    }));
    const total = rows.length;
    const rataRata = total
      ? Number((rows.reduce((sum, row) => sum + Number(row.rating), 0) / total).toFixed(2))
      : 0;

    res.json({ summary: { total, rata_rating: rataRata }, data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil ulasan lembaga' });
  }
});

// POST ulasan baru (siswa hanya bisa satu ulasan per lembaga)
router.post('/:id/ulasan', requireAuth, requireRole('siswa'), async (req, res) => {
  const lembagaId = Number(req.params.id);
  if (!Number.isInteger(lembagaId) || lembagaId <= 0) {
    return res.status(400).json({ message: 'ID lembaga tidak valid' });
  }

  const parsed = parseUlasanBody(req.body);
  if (parsed.error) return res.status(400).json({ message: parsed.error });

  try {
    const [lembagaRows] = await db.query('SELECT lembaga_id FROM lembaga WHERE lembaga_id = ?', [lembagaId]);
    if (lembagaRows.length === 0) {
      return res.status(404).json({ message: 'Lembaga tidak ditemukan' });
    }

    const siswaId = await findSiswaIdByUserId(req.user.user_id);
    if (!siswaId) {
      return res.status(404).json({ message: 'Data siswa tidak ditemukan' });
    }

    const [existing] = await db.query(
      'SELECT ulasan_id FROM ulasan WHERE siswa_id = ? AND lembaga_id = ?',
      [siswaId, lembagaId]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Anda sudah memberi ulasan untuk lembaga ini. Silakan perbarui ulasan Anda.' });
    }

    const [result] = await db.query(
      'INSERT INTO ulasan (siswa_id, lembaga_id, rating, komentar) VALUES (?, ?, ?, ?)',
      [siswaId, lembagaId, parsed.rating, parsed.komentar]
    );

    res.status(201).json({
      message: 'Ulasan berhasil dikirim',
      data: { ulasan_id: result.insertId, lembaga_id: lembagaId, rating: parsed.rating, komentar: parsed.komentar }
    });
  } catch (err) {
    console.error(err);
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Anda sudah memberi ulasan untuk lembaga ini. Silakan perbarui ulasan Anda.' });
    }
    res.status(500).json({ message: 'Gagal mengirim ulasan' });
  }
});

// PUT perbarui ulasan milik siswa yang sedang login
router.put('/:id/ulasan', requireAuth, requireRole('siswa'), async (req, res) => {
  const lembagaId = Number(req.params.id);
  if (!Number.isInteger(lembagaId) || lembagaId <= 0) {
    return res.status(400).json({ message: 'ID lembaga tidak valid' });
  }

  const parsed = parseUlasanBody(req.body);
  if (parsed.error) return res.status(400).json({ message: parsed.error });

  try {
    const [lembagaRows] = await db.query('SELECT lembaga_id FROM lembaga WHERE lembaga_id = ?', [lembagaId]);
    if (lembagaRows.length === 0) {
      return res.status(404).json({ message: 'Lembaga tidak ditemukan' });
    }

    const siswaId = await findSiswaIdByUserId(req.user.user_id);
    if (!siswaId) {
      return res.status(404).json({ message: 'Data siswa tidak ditemukan' });
    }

    const [existing] = await db.query(
      'SELECT ulasan_id FROM ulasan WHERE siswa_id = ? AND lembaga_id = ?',
      [siswaId, lembagaId]
    );
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Ulasan belum ada. Silakan kirim ulasan terlebih dahulu.' });
    }

    await db.query(
      'UPDATE ulasan SET rating = ?, komentar = ? WHERE siswa_id = ? AND lembaga_id = ?',
      [parsed.rating, parsed.komentar, siswaId, lembagaId]
    );

    res.json({
      message: 'Ulasan berhasil diperbarui',
      data: { ulasan_id: existing[0].ulasan_id, lembaga_id: lembagaId, rating: parsed.rating, komentar: parsed.komentar }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal memperbarui ulasan' });
  }
});

module.exports = router;