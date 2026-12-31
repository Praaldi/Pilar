const mysql = require('mysql2');

const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD ?? '', // default XAMPP kosong
  database: process.env.DB_NAME || 'pilar',
  allowPublicKeyRetrieval: true
});

module.exports = db.promise();
