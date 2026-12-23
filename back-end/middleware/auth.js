const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error(
    'JWT_SECRET belum diset atau terlalu pendek (minimal 32 karakter). ' +
    'Salin back-end/.env.example menjadi back-end/.env lalu isi JWT_SECRET dengan string acak yang panjang.'
  );
}
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Sesi tidak valid. Silakan login terlebih dahulu.' });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Sesi telah berakhir. Silakan login ulang.' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak memiliki izin.' });
    }
    next();
  };
}

// Pastikan :user_id pada URL adalah milik user yang sedang login (atau admin).
function requireSelf(paramName = 'user_id') {
  return (req, res, next) => {
    if (req.user.role === 'admin') return next();
    if (Number(req.params[paramName]) !== Number(req.user.user_id)) {
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak boleh mengubah data pengguna lain.' });
    }
    next();
  };
}

module.exports = { JWT_SECRET, JWT_EXPIRES_IN, requireAuth, requireRole, requireSelf };
