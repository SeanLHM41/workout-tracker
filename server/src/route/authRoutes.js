import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { getMe, getOptions, login, logout, register } from '../controllers/authControllers.js';
import requireAuth from '../middleware/auth.js';
import PostgresStore from '../middleware/rateLimitStore.js';

// Slows down password guessing: 10 failed logins per address every 15 minutes
const loginLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    store: new PostgresStore('login'),
    message: { error: 'Too many attempts. Try again in 15 minutes.' }
});

// Stops one address from creating accounts in bulk
const registerLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 20,
    store: new PostgresStore('register'),
    message: { error: 'Too many attempts. Try again in an hour.' }
});

const authRoutes = Router();

authRoutes.get('/options', getOptions);
authRoutes.post('/register', registerLimit, register);
authRoutes.post('/login', loginLimit, login);
authRoutes.post('/logout', requireAuth, logout);
authRoutes.get('/me', requireAuth, getMe);

export default authRoutes;
