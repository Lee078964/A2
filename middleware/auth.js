import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { cfg } from '../config.js';

const verifier = CognitoJwtVerifier.create({
  userPoolId: cfg.userPoolId,
  tokenUse: 'id',              // verify the IdToken
  clientId: cfg.clientId
});

export async function requireAuth(req, res, next) {
  try {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Missing Bearer token' });

    const payload = await verifier.verify(token);
    // Attach selected claims for later use
    req.user = {
      sub: payload.sub,
      email: payload.email || payload['cognito:username'],
      username: payload['cognito:username'] || payload.email
    };
    next();
  } catch (err) {
    console.error('JWT verify failed:', err);
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}
