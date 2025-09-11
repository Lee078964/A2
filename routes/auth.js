import express from 'express';
import crypto from 'crypto';
import { cfg } from '../config.js';
import {
  CognitoIdentityProviderClient,
  SignUpCommand,
  ConfirmSignUpCommand,
  InitiateAuthCommand
} from '@aws-sdk/client-cognito-identity-provider';

const router = express.Router();
const client = new CognitoIdentityProviderClient({ region: cfg.region });

function secretHash(usernameOrEmail) {
  // HMAC-SHA256 of username + clientId using clientSecret, base64
  const hmac = crypto.createHmac('sha256', cfg.clientSecret);
  hmac.update(usernameOrEmail + cfg.clientId);
  return hmac.digest('base64');
}

/**
 * POST /auth/signup
 * { username, password, email }
 */
router.post('/signup', async (req, res, next) => {
  try {
    const { username, password, email } = req.body || {};
    if (!username || !password || !email) {
      return res.status(400).json({ error: 'username, password, email required' });
    }

    const cmd = new SignUpCommand({
      ClientId: cfg.clientId,
      SecretHash: secretHash(username),
      Username: username,
      Password: password,
      UserAttributes: [
        { Name: 'email', Value: email }
      ]
    });

    const out = await client.send(cmd);
    res.json({ userConfirmed: out.UserConfirmed ?? false, codeDelivery: out.CodeDeliveryDetails });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /auth/confirm
 * { username, code }
 */
router.post('/confirm', async (req, res, next) => {
  try {
    const { username, code } = req.body || {};
    if (!username || !code) return res.status(400).json({ error: 'username and code required' });

    const cmd = new ConfirmSignUpCommand({
      ClientId: cfg.clientId,
      SecretHash: secretHash(username),
      Username: username,
      ConfirmationCode: code
    });

    await client.send(cmd);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /auth/login
 * { username, password }
 * Returns IdToken to be used as Bearer token
 */
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) return res.status(400).json({ error: 'username and password required' });

    const cmd = new InitiateAuthCommand({
      ClientId: cfg.clientId,
      AuthFlow: 'USER_PASSWORD_AUTH',
      AuthParameters: {
        USERNAME: username,
        PASSWORD: password,
        SECRET_HASH: secretHash(username)
      }
    });

    const out = await client.send(cmd);
    const idToken = out.AuthenticationResult?.IdToken;
    const accessToken = out.AuthenticationResult?.AccessToken;
    const refreshToken = out.AuthenticationResult?.RefreshToken;

    if (!idToken) return res.status(401).json({ error: 'Login failed' });
    res.json({ idToken, accessToken, refreshToken });
  } catch (err) {
    next(err);
  }
});

export default router;
