const express = require('express');
const cors = require('cors');
const path = require('path'); // <--- TAMBAHAN 1
const authRoutes = require('./routes/auth');
const lembagaRoutes = require('./routes/lembaga');
const profilRoutes = require('./routes/profil'); // <--- TAMBAHAN 2

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); // <--- TAMBAHAN 3

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Back-end Pilar aktif!' });
});

app.use('/api/auth', authRoutes);
app.use('/api/lembaga', lembagaRoutes);
app.use('/api/profil', profilRoutes); // <--- TAMBAHAN 4

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server Pilar berjalan di http://localhost:${PORT}`);
});