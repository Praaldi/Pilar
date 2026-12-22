const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../config/db'); 

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `profil-${Date.now()}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error('Format file harus JPG, PNG, atau WEBP'), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 } // maks 2MB
});

// POST /api/profil/foto
router.post('/foto', upload.single('foto'), async (req, res) => {
  try {
    const { user_id } = req.body;
    if (!req.file) {
      return res.status(400).json({ message: 'File foto wajib diunggah' });
    }
    if (!user_id) {
      return res.status(400).json({ message: 'user_id wajib dikirim' });
    }

    const fotoUrl = `/uploads/${req.file.filename}`;

    // Sudah disesuaikan menggunakan tabel 'user'
    await db.query('UPDATE user SET foto_url = ? WHERE user_id = ?', [fotoUrl, user_id]);

    res.json({
      message: 'Foto profil berhasil diperbarui',
      foto_url: fotoUrl
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menyimpan foto profil' });
  }
});

module.exports = router;