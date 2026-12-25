import pool from '../db/pool.js';

// Keeps express-rate-limit's counts in Postgres. The live site can run as several
// copies that start and stop, so counts kept in memory would be lost.
export default class PostgresStore {
    constructor(name) {
        this.prefix = `${name}:`;
        this.localKeys = false;
    }

    init(options) {
        this.windowMs = options.windowMs;
    }

    async increment(key) {
        await pool.query('DELETE FROM rate_limits WHERE resets_at <= now()');
        const result = await pool.query(
            `INSERT INTO rate_limits (key, hits, resets_at)
             VALUES ($1, 1, now() + $2 * INTERVAL '1 millisecond')
             ON CONFLICT (key) DO UPDATE SET hits = rate_limits.hits + 1
             RETURNING hits, resets_at`,
            [this.prefix + key, this.windowMs]
        );
        return { totalHits: result.rows[0].hits, resetTime: result.rows[0].resets_at };
    }

    async decrement(key) {
        await pool.query('UPDATE rate_limits SET hits = hits - 1 WHERE key = $1 AND hits > 0', [this.prefix + key]);
    }

    async resetKey(key) {
        await pool.query('DELETE FROM rate_limits WHERE key = $1', [this.prefix + key]);
    }
}
