const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const router = express.Router();
const JWT_SECRET = 'pilar_secret_expo_2026';

// REGISTER (siswa / lembaga)
router.post('/register', async (req, res) => {
  try {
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

    // Pastikan role hanya 'siswa' atau 'lembaga'
    const userRole = (role === 'lembaga') ? 'lembaga' : 'siswa';
    const password_hash = await bcrypt.hash(password, 10);

    const [userResult] = await db.query(
      'INSERT INTO user (first_name, last_name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
      [first_name, last_name, email, password_hash, userRole]
    );

    const user_id = userResult.insertId;

    if (userRole === 'siswa') {
      await db.query(
        'INSERT INTO siswa (user_id, no_telepon, kota, jenjang) VALUES (?, ?, ?, ?)',
        [user_id, no_telepon || '', kota || '', jenjang || '']
      );
    } else if (userRole === 'lembaga') {
      const nama_lembaga = `${first_name} ${last_name}`.trim();
      await db.query(
        'INSERT INTO lembaga (user_id, nama_lembaga, email_lembaga, status_verifikasi) VALUES (?, ?, ?, ?)',
        [user_id, nama_lembaga, email, 'pending']
      );
    }

    res.status(201).json({
      message: 'Registrasi berhasil!',
      user_id,
      role: userRole
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ message: err.message, error: err.message });
  }
});

// LOGIN (siswa / lembaga / admin)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await db.query('SELECT * FROM user WHERE email = ?', [email]);

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Email tidak ditemukan', error: 'Email tidak ditemukan' });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Password salah', error: 'Password salah' });
    }

    const token = jwt.sign(
      { user_id: user.user_id, role: user.role },
      JWT_SECRET,
      { expiresIn: '1d' }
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
    res.status(500).json({ message: err.message, error: err.message });
  }
});

module.exports = router;