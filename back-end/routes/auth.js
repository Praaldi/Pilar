const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const router = express.Router();
const JWT_SECRET = 'pilar_secret_expo_2026';

// REGISTER SISWA
router.post('/register', async (req, res) => {
  try {
    const { first_name, last_name, email, password, no_telepon, kota, jenjang } = req.body;
    const password_hash = await bcrypt.hash(password, 10);

    const [userResult] = await db.query(
      'INSERT INTO user (first_name, last_name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
      [first_name, last_name, email, password_hash, 'siswa']
    );

    const user_id = userResult.insertId;
    await db.query(
      'INSERT INTO siswa (user_id, no_telepon, kota, jenjang) VALUES (?, ?, ?, ?)',
      [user_id, no_telepon, kota, jenjang]
    );

    res.status(201).json({ message: 'Registrasi berhasil!', user_id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// LOGIN (siswa / lembaga / admin)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await db.query('SELECT * FROM user WHERE email = ?', [email]);

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Email tidak ditemukan' });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Password salah' });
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
        role: user.role
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;