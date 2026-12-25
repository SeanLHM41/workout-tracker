// Creates an account or changes its password:  npm run set-password -- <username>
import 'dotenv/config';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import pool from '../src/db/pool.js';
import { hashPassword, MAX_PASSWORD, MIN_PASSWORD } from '../src/utils/password.js';
import { isValidUsername, USERNAME_RULE } from '../src/utils/username.js';

let hidden = false;
const output = new Writable({
    write(chunk, encoding, done) {
        if (!hidden) process.stdout.write(chunk);
        done();
    }
});
const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();

const ask = async (question, secret = false) => {
    process.stdout.write(question);
    hidden = secret;
    const { value = '' } = await lines.next();
    hidden = false;
    if (secret) process.stdout.write('\n');
    return value;
};

const run = async () => {
    const username = process.argv[2]?.trim();
    if (!username) throw new Error('Usage: npm run set-password -- <username>');

    const found = await pool.query('SELECT id, username FROM users WHERE LOWER(username) = LOWER($1)', [username]);
    const user = found.rows[0];

    if (!user) {
        if (!isValidUsername(username)) throw new Error(USERNAME_RULE);
        const answer = await ask(`There is no user "${username}". Create it? (y/n) `);
        if (answer.trim().toLowerCase() !== 'y') throw new Error('Nothing changed.');
    }

    const password = await ask(`New password for ${user?.username ?? username} (it won't show as you type): `, true);
    if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
        throw new Error(`Use ${MIN_PASSWORD} to ${MAX_PASSWORD} characters. Nothing changed.`);
    }
    if (password !== await ask('Type it again: ', true)) throw new Error("Those didn't match. Nothing changed.");

    const hash = await hashPassword(password);
    if (user) {
        await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, user.id]);
        await pool.query('DELETE FROM sessions WHERE user_id = $1', [user.id]); // log out everywhere
        console.log(`Password changed for ${user.username}.`);
    } else {
        await pool.query('INSERT INTO users (username, password_hash) VALUES ($1, $2)', [username, hash]);
        console.log(`Created ${username}.`);
    }
};

try {
    await run();
} catch (err) {
    console.error(err.message);
    process.exitCode = 1;
} finally {
    rl.close();
    await pool.end();
}
