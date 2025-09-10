// middleware/auth.js
const { CognitoJwtVerifier } = require("aws-jwt-verify");

// Load from SSM at boot (see config loader below) or env fallback:
const COGNITO_USER_POOL_ID = process.env.COGNITO_USER_POOL_ID;
const COGNITO_CLIENT_ID = process.env.COGNITO_CLIENT_ID;

const verifier = CognitoJwtVerifier.create({
  userPoolId: COGNITO_USER_POOL_ID,
  tokenUse: "id",         // we’ll use the IdToken in login response
  clientId: COGNITO_CLIENT_ID
});

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const idToken = authHeader && authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!idToken) return res.sendStatus(401);
  try {
    const payload = await verifier.verify(idToken);
    // Attach user to request
    req.user = { username: payload["cognito:username"], email: payload.email, sub: payload.sub };
    next();
  } catch (e) {
    return res.sendStatus(401);
  }
};

module.exports = { authenticateToken };
