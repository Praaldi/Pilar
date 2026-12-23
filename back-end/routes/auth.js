const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../middleware/auth');

const router = express.Router();

// REGISTER (siswa / lembaga)
router.post('/register', async (req, res) => {
  const {
    first_name,
    last_name,
    email,
    password,
    role,
    no_telepon,
    kota,
    jenjang
  } = req.body;

  if (!first_name || !last_name || !email || !password) {
    return res.status(400).json({ message: 'Nama, email, dan kata sandi wajib diisi' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Kata sandi minimal 8 karakter' });
  }

  // Pastikan role hanya 'siswa' atau 'lembaga' (admin tidak bisa didaftarkan dari sini)
  const userRole = role === 'lembaga' ? 'lembaga' : 'siswa';

  let conn;
  try {
    const password_hash = await bcrypt.hash(password, 10);
    conn = await db.getConnection();
    await conn.beginTransaction();

    const [userResult] = await conn.query(
      'INSERT INTO user (first_name, last_name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
      [first_name, last_name, email, password_hash, userRole]
    );

    const user_id = userResult.insertId;

    if (userRole === 'siswa') {
      await conn.query(
        'INSERT INTO siswa (user_id, no_telepon, kota, jenjang) VALUES (?, ?, ?, ?)',
        [user_id, no_telepon || '', kota || '', jenjang || '']
      );
    } else {
      const nama_lembaga = `${first_name} ${last_name}`.trim();
      // kolom kota NOT NULL di skema, jadi selalu kirim nilai
      await conn.query(
        'INSERT INTO lembaga (user_id, nama_lembaga, kota, no_telepon, email_lembaga, status_verifikasi) VALUES (?, ?, ?, ?, ?, ?)',
        [user_id, nama_lembaga, (kota || '').trim() || 'Belum diisi', no_telepon || null, email, 'pending']
      );
    }

    await conn.commit();

    res.status(201).json({
      message: 'Registrasi berhasil!',
      user_id,
      role: userRole
    });
  } catch (err) {
    if (conn) {
      try { await conn.rollback(); } catch (_) { /* ignore */ }
    }
    console.error('Register error:', err);
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Email sudah terdaftar' });
    }
    res.status(500).json({ message: 'Registrasi gagal. Silakan coba lagi.' });
  } finally {
    if (conn) conn.release();
  }
});

// LOGIN (siswa / lembaga / admin)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: 'Email dan kata sandi wajib diisi' });
    }

    const [rows] = await db.query('SELECT * FROM user WHERE email = ?', [email]);

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Email atau kata sandi salah' });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Email atau kata sandi salah' });
    }

    const token = jwt.sign(
      { user_id: user.user_id, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.json({
      message: 'Login berhasil',
      token,
      user: {
        user_id: user.user_id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        role: user.role,
        foto_url: user.foto_url || null
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Login gagal. Silakan coba lagi.' });
  }
});

module.exports = router;
