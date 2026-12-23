// Migrasi idempoten: jalankan dengan `npm run migrate` di folder back-end
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });
const db = require('../config/db');

async function main() {
  const [cols] = await db.query("SHOW COLUMNS FROM user LIKE 'foto_url'");
  if (cols.length === 0) {
    await db.query('ALTER TABLE user ADD COLUMN foto_url VARCHAR(255) NULL AFTER role');
    console.log('Kolom user.foto_url berhasil ditambahkan.');
  } else {
    console.log('Kolom user.foto_url sudah ada, tidak ada perubahan.');
  }
}

main()
  .catch((err) => {
    console.error('Migrasi gagal:', err.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
