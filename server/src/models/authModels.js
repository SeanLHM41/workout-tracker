import pool from '../db/pool.js';

export const getLoginByUsername = async (username) => {
    const result = await pool.query('SELECT id, username, password_hash FROM users WHERE LOWER(username) = LOWER($1)', [username]);
    return result.rows[0];
};

export const createUser = async (username, passwordHash) => {
    const result = await pool.query(
        'INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id, username',
        [username, passwordHash]
    );
    return result.rows[0];
};

export const createSession = async (tokenHash, userId, days) => {
    await pool.query('DELETE FROM sessions WHERE expires_at <= now()');
    await pool.query(
        'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + MAKE_INTERVAL(days => $3))',
        [tokenHash, userId, days]
    );
};

export const getSessionUser = async (tokenHash) => {
    const result = await pool.query(
        `SELECT users.id, users.username
         FROM sessions
         JOIN users ON users.id = sessions.user_id
         WHERE sessions.token_hash = $1 AND sessions.expires_at > now()`,
        [tokenHash]
    );
    return result.rows[0];
};

export const deleteSession = async (tokenHash) => {
    await pool.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash]);
};
