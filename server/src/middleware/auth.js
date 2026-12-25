import { createHash } from 'node:crypto';
import { getSessionUser } from '../models/authModels.js';

export const hashToken = (token) => createHash('sha256').update(token).digest('hex');

// Expects the header: Authorization: Bearer <token from POST /auth/login>
const requireAuth = async (req, res, next) => {
    const [scheme, token] = (req.get('authorization') ?? '').split(' ');
    const tokenHash = scheme.toLowerCase() === 'bearer' && token ? hashToken(token) : null;
    const user = tokenHash ? await getSessionUser(tokenHash) : null;

    if (!user) {
        const err = new Error('Please log in');
        err.status = 401;
        throw err;
    }

    req.userId = user.id;
    req.user = user;
    req.tokenHash = tokenHash;
    next();
}


export default requireAuth;
