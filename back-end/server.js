const express = require('express');
const cors = require('cors');
const path = require('path');
const authRoutes = require('./routes/auth');
const lembagaRoutes = require('./routes/lembaga');
const profilRoutes = require('./routes/profil');
const favoritRoutes = require('./routes/favorit');
const perbandinganRoutes = require('./routes/perbandingan');
const lembagaDashboardRoutes = require('./routes/lembagaDashboard');
const adminRoutes = require('./routes/admin'); // <--- TAMBAHAN BARU

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Back-end Pilar aktif!' });
});

app.use('/api/auth', authRoutes);
app.use('/api/lembaga', lembagaRoutes);
app.use('/api/profil', profilRoutes);
app.use('/api/favorit', favoritRoutes);
app.use('/api/perbandingan', perbandinganRoutes);
app.use('/api/lembaga-dashboard', lembagaDashboardRoutes);
app.use('/api/admin', adminRoutes); // <--- TAMBAHAN BARU

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server Pilar berjalan di http://localhost:${PORT}`);
});