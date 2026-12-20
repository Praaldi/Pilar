const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const lembagaRoutes = require('./routes/lembaga');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Back-end Pilar aktif!' });
});

app.use('/api/auth', authRoutes);
app.use('/api/lembaga', lembagaRoutes);

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server Pilar berjalan di http://localhost:${PORT}`);
});