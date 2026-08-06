import crypto from 'crypto';

const SECRET = process.env.TOKEN_SECRET || 'pulip-secret';
const TTL_MS = 12 * 60 * 60 * 1000; // 12h

function sign(payloadB64) {
  return crypto.createHmac('sha256', SECRET).update(payloadB64).digest('base64url');
}

export function issueToken() {
  const payload = { admin: true, exp: Date.now() + TTL_MS };
  const b64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${b64}.${sign(b64)}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return false;
  const [b64, sig] = token.split('.');
  if (sign(b64) !== sig) return false;
  try {
    const payload = JSON.parse(Buffer.from(b64, 'base64url').toString('utf8'));
    return payload.admin === true && payload.exp > Date.now();
  } catch {
    return false;
  }
}

// Express middleware: require admin
export function requireAdmin(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!verifyToken(token)) return res.status(401).json({ error: '운영자 인증이 필요합니다.' });
  next();
}
