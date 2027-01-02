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

  const [fotoTables] = await db.query("SHOW TABLES LIKE 'lembaga_foto'");
  if (fotoTables.length === 0) {
    await db.query(`
      CREATE TABLE lembaga_foto (
        foto_id    INT          NOT NULL AUTO_INCREMENT,
        lembaga_id INT          NOT NULL,
        foto_url   VARCHAR(255) NOT NULL,
        created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT pk_lembaga_foto PRIMARY KEY (foto_id),
        CONSTRAINT fk_foto_lembaga FOREIGN KEY (lembaga_id) REFERENCES lembaga (lembaga_id)
                                       ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    console.log('Tabel lembaga_foto berhasil dibuat.');
  } else {
    console.log('Tabel lembaga_foto sudah ada, tidak ada perubahan.');
  }
}

main()
  .catch((err) => {
    console.error('Migrasi gagal:', err.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
