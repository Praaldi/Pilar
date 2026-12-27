require('dotenv').config({ quiet: true });

const express = require('express');
const cors = require('cors');
const path = require('path');
const authRoutes = require('./routes/auth');
const lembagaRoutes = require('./routes/lembaga');
const profilRoutes = require('./routes/profil');
const favoritRoutes = require('./routes/favorit');
const perbandinganRoutes = require('./routes/perbandingan');
const lembagaDashboardRoutes = require('./routes/lembagaDashboard');
const adminRoutes = require('./routes/admin');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Sajikan front-end (hanya folder/file publik, bukan back-end atau docs)
const root = path.join(__dirname, '..');
for (const dir of ['css', 'js', 'media']) {
  app.use(`/${dir}`, express.static(path.join(root, dir)));
}
const pages = ['index', 'login', 'register', 'demo', 'dashboard-siswa', 'dashboard-lembaga', 'dashboard-admin'];
app.get('/', (req, res) => res.sendFile(path.join(root, 'index.html')));
for (const page of pages) {
  app.get(`/${page}.html`, (req, res) => res.sendFile(path.join(root, `${page}.html`)));
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Back-end Pilar aktif!' });
});

app.use('/api/auth', authRoutes);
app.use('/api/lembaga', lembagaRoutes);
app.use('/api/profil', profilRoutes);
app.use('/api/favorit', favoritRoutes);
app.use('/api/perbandingan', perbandinganRoutes);
app.use('/api/lembaga-dashboard', lembagaDashboardRoutes);
app.use('/api/admin', adminRoutes);

// Error handler (termasuk error upload dari multer) agar selalu mengembalikan JSON
app.use((err, req, res, next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'Ukuran file maksimal 2MB' });
  }
  if (err) {
    console.error('Unhandled error:', err);
    return res.status(400).json({ message: err.message || 'Terjadi kesalahan pada server' });
  }
  next();
});

const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, () => {
  console.log(`Server Pilar berjalan di http://localhost:${PORT}`);
});
