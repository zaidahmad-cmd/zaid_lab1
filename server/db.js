const { Pool } = require('pg');

const pool = new Pool({
    user: 'zaid',
    host: 'localhost',
    database: 'taskflow',
    password: 'your_password',
    port: 5432,
});

module.exports = pool;