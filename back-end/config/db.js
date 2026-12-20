const mysql = require('mysql2');

const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '', // default XAMPP kosong
  database: 'pilar'
});

module.exports = db.promise();