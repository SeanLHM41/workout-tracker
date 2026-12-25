import { randomBytes, timingSafeEqual } from 'node:crypto';
import { hashToken } from '../middleware/auth.js';
import { createSession, createUser, deleteSession, getLoginByUsername } from '../models/authModels.js';
import { hashPassword, MAX_PASSWORD, MIN_PASSWORD, verifyPassword } from '../utils/password.js';
import { isValidUsername, USERNAME_RULE } from '../utils/username.js';

const SESSION_DAYS = 30;

// Set INVITE_CODE to only let people with the code register. Leave it out for open sign-up.
const inviteCode = process.env.INVITE_CODE?.trim();

const inviteMatches = (given) =>
    typeof given === 'string' && timingSafeEqual(Buffer.from(hashToken(given.trim())), Buffer.from(hashToken(inviteCode)));

// Checked when the username doesn't exist, so both cases take the same time
const dummyHash = await hashPassword(randomBytes(16).toString('hex'));

const httpError = (status, message) => {
    const err = new Error(message);
    err.status = status;
    return err;
};

// Starts a login session and returns what the app needs to stay logged in
const startSession = async (user) => {
    const token = randomBytes(32).toString('base64url');
    await createSession(hashToken(token), user.id, SESSION_DAYS);
    return { token, user: { id: user.id, username: user.username } };
};

// Tells the register page whether to ask for an invite code
export const getOptions = async (req, res) => {
    res.status(200).json({
        success: true,
        data: { inviteRequired: Boolean(inviteCode) }
    });
};

export const register = async (req, res) => {
    const { username, password, invite } = req.body ?? {};

    if (inviteCode && !inviteMatches(invite)) {
        throw httpError(403, "That invite code isn't right");
    }

    if (typeof username !== 'string' || !isValidUsername(username.trim())) {
        throw httpError(400, USERNAME_RULE);
    }
    if (typeof password !== 'string' || password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
        throw httpError(400, `Password must be ${MIN_PASSWORD} to ${MAX_PASSWORD} characters`);
    }

    const name = username.trim();
    if (await getLoginByUsername(name)) {
        throw httpError(409, 'That username is taken');
    }

    let user;
    try {
        user = await createUser(name, await hashPassword(password));
    } catch (err) {
        // Someone else took the name in the moment since we checked
        if (err.code === '23505') throw httpError(409, 'That username is taken');
        throw err;
    }

    res.status(201).json({
        success: true,
        data: await startSession(user)
    });
};

export const login = async (req, res) => {
    const { username, password } = req.body ?? {};

    if (typeof username !== 'string' || typeof password !== 'string' || username.trim() === '' || password === '') {
        throw httpError(400, 'Enter your username and password');
    }

    const user = password.length <= MAX_PASSWORD ? await getLoginByUsername(username.trim()) : null;
    const matches = await verifyPassword(password.slice(0, MAX_PASSWORD), user?.password_hash ?? dummyHash);

    if (!user?.password_hash || !matches) {
        throw httpError(401, 'Wrong username or password');
    }

    res.status(200).json({
        success: true,
        data: await startSession(user)
    });
};

export const logout = async (req, res) => {
    await deleteSession(req.tokenHash);
    res.status(204).send();
};

export const getMe = async (req, res) => {
    res.status(200).json({
        success: true,
        data: req.user
    });
};
