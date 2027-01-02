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

  const [bayarTables] = await db.query("SHOW TABLES LIKE 'pembayaran_promosi'");
  if (bayarTables.length === 0) {
    await db.query(`
      CREATE TABLE pembayaran_promosi (
        pembayaran_id  INT            NOT NULL AUTO_INCREMENT,
        promosi_id     INT            NOT NULL,
        lembaga_id     INT            NOT NULL,
        jumlah         DECIMAL(12,2)  NOT NULL DEFAULT 100000.00,
        status         ENUM('menunggu','lunas','ditolak') NOT NULL DEFAULT 'menunggu',
        bukti_url      VARCHAR(255)   NULL,
        catatan_admin  TEXT           NULL,
        created_at     DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at     DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        confirmed_at   DATETIME       NULL,
        confirmed_by   INT            NULL,
        CONSTRAINT pk_pembayaran_promosi PRIMARY KEY (pembayaran_id),
        CONSTRAINT uq_pembayaran_promosi UNIQUE (promosi_id),
        CONSTRAINT fk_pembayaran_promosi FOREIGN KEY (promosi_id) REFERENCES promosi (promosi_id)
                                          ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_pembayaran_lembaga FOREIGN KEY (lembaga_id) REFERENCES lembaga (lembaga_id)
                                          ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_pembayaran_admin FOREIGN KEY (confirmed_by) REFERENCES user (user_id)
                                        ON DELETE SET NULL ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    console.log('Tabel pembayaran_promosi berhasil dibuat.');
  } else {
    console.log('Tabel pembayaran_promosi sudah ada, tidak ada perubahan.');
  }

  // Pastikan default harga terbaru (Rp 100.000) pada database yang sudah ada.
  const [jumlahCols] = await db.query("SHOW COLUMNS FROM pembayaran_promosi LIKE 'jumlah'");
  if (jumlahCols.length > 0 && Number(jumlahCols[0].Default) !== 100000) {
    await db.query(
      'ALTER TABLE pembayaran_promosi MODIFY jumlah DECIMAL(12,2) NOT NULL DEFAULT 100000.00'
    );
    console.log('Default jumlah pembayaran promosi diubah menjadi 100000.00.');
  }

  // Promosi lama (sebelum fitur pembayaran) dianggap sudah lunas agar tetap tampil.
  const [backfill] = await db.query(`
    INSERT INTO pembayaran_promosi (promosi_id, lembaga_id, jumlah, status, confirmed_at)
    SELECT p.promosi_id, p.lembaga_id, 50000.00, 'lunas', NOW()
    FROM promosi p
    LEFT JOIN pembayaran_promosi pp ON pp.promosi_id = p.promosi_id
    WHERE pp.pembayaran_id IS NULL
  `);
  if (backfill.affectedRows > 0) {
    console.log(`${backfill.affectedRows} pembayaran promosi lama berhasil dilunaskan.`);
  }
}

main()
  .catch((err) => {
    console.error('Migrasi gagal:', err.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
