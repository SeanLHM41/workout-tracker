import pg from 'pg';

const { Pool } = pg;

// Return DATE columns as plain 'YYYY-MM-DD' text. By default pg turns them into
// a local-midnight Date, which becomes the previous day when sent as UTC JSON.
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

const pool = new Pool({
    connectionString: process.env.DATABASE_URL
})

// Hosted databases close idle connections. Without this, that would crash the server.
pool.on('error', (err) => {
    console.error('Idle database connection closed:', err.message);
});

export default pool;