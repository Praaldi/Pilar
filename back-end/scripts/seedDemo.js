// Membuat/memperbarui akun demo yang dipakai tombol login cepat di login.html
// Jalankan dengan `npm run seed:demo` di folder back-end
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });
const bcrypt = require('bcryptjs');
const db = require('../config/db');

// Pengaman: jangan sampai akun demo (dengan password yang tertulis di frontend)
// tidak sengaja dibuat di database production/remote.
const isProduction = process.env.NODE_ENV === 'production';
const isLocalDb = ['localhost', '127.0.0.1', '::1'].includes(process.env.DB_HOST || 'localhost');
if (isProduction || (!isLocalDb && process.env.ALLOW_REMOTE_DEMO_SEED !== 'true')) {
  console.error(
    'Seed demo dibatalkan: hanya untuk database lokal (bukan production/remote).\n' +
    'Jika benar-benar perlu, set ALLOW_REMOTE_DEMO_SEED=true secara sadar.'
  );
  process.exit(1);
}

const demos = [
  {
    first_name: 'Andi',
    last_name: 'Pratama',
    email: 'siswa@pilar.id',
    password: 'demo123',
    role: 'siswa',
    siswa: { no_telepon: '081234567890', kota: 'Yogyakarta', jenjang: 'SMA' }
  },
  {
    first_name: 'Primagama',
    last_name: 'Jaksel',
    email: 'lembaga@pilar.id',
    password: 'demo123',
    role: 'lembaga',
    lembaga: {
      nama_lembaga: 'Primagama Jaksel',
      kota: 'Yogyakarta',
      kecamatan: 'Depok',
      alamat_lengkap: 'Jl. Kaliurang KM 6',
      no_telepon: '0274-551200',
      email_lembaga: 'lembaga@pilar.id',
      deskripsi: 'Akun demo lembaga bimbingan belajar.',
      status_verifikasi: 'verified'
    }
  },
  {
    first_name: 'Admin',
    last_name: 'PILAR',
    email: 'admin@pilar.id',
    password: 'admin123',
    role: 'admin'
  }
];

async function seedOne(conn, demo) {
  const hash = await bcrypt.hash(demo.password, 10);
  const [existing] = await conn.query('SELECT user_id FROM user WHERE email = ?', [demo.email]);
  let userId;

  if (existing.length > 0) {
    userId = existing[0].user_id;
    await conn.query(
      'UPDATE user SET first_name = ?, last_name = ?, password_hash = ?, role = ? WHERE user_id = ?',
      [demo.first_name, demo.last_name, hash, demo.role, userId]
    );
  } else {
    const [result] = await conn.query(
      'INSERT INTO user (first_name, last_name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
      [demo.first_name, demo.last_name, demo.email, hash, demo.role]
    );
    userId = result.insertId;
  }

  if (demo.role === 'siswa') {
    const [rows] = await conn.query('SELECT siswa_id FROM siswa WHERE user_id = ?', [userId]);
    if (rows.length === 0) {
      await conn.query(
        'INSERT INTO siswa (user_id, no_telepon, kota, jenjang) VALUES (?, ?, ?, ?)',
        [userId, demo.siswa.no_telepon, demo.siswa.kota, demo.siswa.jenjang]
      );
    }
  } else if (demo.role === 'lembaga') {
    const l = demo.lembaga;
    const [rows] = await conn.query('SELECT lembaga_id FROM lembaga WHERE user_id = ?', [userId]);
    if (rows.length === 0) {
      await conn.query(
        `INSERT INTO lembaga (user_id, nama_lembaga, kota, kecamatan, alamat_lengkap,
                              no_telepon, email_lembaga, deskripsi, status_verifikasi, verified_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [userId, l.nama_lembaga, l.kota, l.kecamatan, l.alamat_lengkap, l.no_telepon,
         l.email_lembaga, l.deskripsi, l.status_verifikasi]
      );
    }
  } else if (demo.role === 'admin') {
    const [rows] = await conn.query('SELECT admin_id FROM admin WHERE user_id = ?', [userId]);
    if (rows.length === 0) {
      await conn.query('INSERT INTO admin (user_id) VALUES (?)', [userId]);
    }
  }

  console.log(`✓ ${demo.email} (${demo.role}) / ${demo.password}`);
}

async function main() {
  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();
    for (const demo of demos) {
      await seedOne(conn, demo);
    }
    await conn.commit();
    console.log('Akun demo berhasil dibuat/diperbarui.');
  } catch (err) {
    if (conn) {
      try { await conn.rollback(); } catch (_) { /* ignore */ }
    }
    throw err;
  } finally {
    if (conn) conn.release();
  }
}

main()
  .catch((err) => {
    console.error('Seed demo gagal:', err.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
