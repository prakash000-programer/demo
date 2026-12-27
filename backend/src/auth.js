import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { query } from './db.js';

const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32 || secret === 'replace-with-a-random-secret-at-least-32-characters') {
  throw new Error('Set JWT_SECRET to a unique random value of at least 32 characters.');
}

export async function requireAuth(req, res, next) {
  const token = req.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    return res.status(401).json({ message: 'Authentication required.' });
  }

  try {
    const claims = jwt.verify(token, secret);
    if (typeof claims !== 'object' || typeof claims.sid !== 'string') {
      return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
    }

    const result = await query(
      `SELECT u.id, u.email, u.full_name AS name, u.role, u.status, u.account_id,
              s.session_id
       FROM auth_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.session_id = $1 AND s.user_id = $2
         AND s.revoked_at IS NULL AND s.expires_at > now() AND u.status = 'ACTIVE'`,
      [claims.sid, claims.sub]
    );
    if (!result.rowCount) {
      return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
    }
    req.user = result.rows[0];
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
    }
    return next(error);
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to perform this action.' });
    }
    return next();
  };
}

export async function createSession(userId) {
  const sessionId = crypto.randomUUID();
  const expiresIn = process.env.JWT_EXPIRES_IN || '8h';
  const token = jwt.sign({ sid: sessionId }, secret, {
    subject: userId,
    expiresIn,
  });
  const decoded = jwt.decode(token);
  await query(
    'INSERT INTO auth_sessions (session_id, user_id, expires_at) VALUES ($1, $2, to_timestamp($3))',
    [sessionId, userId, decoded.exp]
  );
  return token;
}
