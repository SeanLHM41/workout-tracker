import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);

export const MIN_PASSWORD = 8;
export const MAX_PASSWORD = 200;

const KEY_LENGTH = 64;
const COST = { N: 2 ** 16, r: 8, p: 2 };

const derive = (password, salt, { N, r, p }) =>
    scrypt(password, salt, KEY_LENGTH, { N, r, p, maxmem: 256 * N * r });

// Stored as scrypt$N$r$p$salt$key, so the cost can be raised later without breaking old hashes
export const hashPassword = async (password) => {
    const salt = randomBytes(16);
    const key = await derive(password, salt, COST);
    return ['scrypt', COST.N, COST.r, COST.p, salt.toString('base64'), key.toString('base64')].join('$');
};

export const verifyPassword = async (password, stored) => {
    const [, N, r, p, salt, key] = stored.split('$');
    const expected = Buffer.from(key, 'base64');
    const actual = await derive(password, Buffer.from(salt, 'base64'), { N: Number(N), r: Number(r), p: Number(p) });
    return timingSafeEqual(actual, expected);
};
