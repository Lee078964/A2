// routes/auth.js
const express = require("express");
const { CognitoIdentityProviderClient, SignUpCommand, ConfirmSignUpCommand, InitiateAuthCommand } = require("@aws-sdk/client-cognito-identity-provider");
const { loadConfig } = require("../config/cloudConfig");

const router = express.Router();
const region = process.env.AWS_REGION || "ap-southeast-2";
const cognito = new CognitoIdentityProviderClient({ region });
const userPoolId = process.env.COGNITO_USER_POOL_ID;
const clientId = process.env.COGNITO_CLIENT_ID;

// POST /auth/signup
router.post("/signup", async (req, res) => {
  const { username, password, email } = req.body || {};
  if (!username || !password || !email) return res.status(400).json({ error: "username, password, email required" });
  try {
    await cognito.send(new SignUpCommand({
      ClientId: clientId,
      Username: username,
      Password: password,
      UserAttributes: [{ Name: "email", Value: email }]
    }));
    res.json({ message: "Sign-up successful. Please check email to confirm." });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// POST /auth/confirm
router.post("/confirm", async (req, res) => {
  const { username, code } = req.body || {};
  if (!username || !code) return res.status(400).json({ error: "username and code required" });
  try {
    await cognito.send(new ConfirmSignUpCommand({ ClientId: clientId, Username: username, ConfirmationCode: code }));
    res.json({ message: "Confirmation successful" });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// POST /auth/login  -> returns IdToken (JWT)
router.post("/login", async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: "username and password required" });
  try {
    const { COGNITO_CLIENT_SECRET } = await loadConfig();
    const authParams = { USERNAME: username, PASSWORD: password };
    if (COGNITO_CLIENT_SECRET) {
      // If your app client is configured with a secret
      authParams.SECRET_HASH = ""; // optional: you can compute secret hash if required
    }
    const out = await cognito.send(new InitiateAuthCommand({
      AuthFlow: "USER_PASSWORD_AUTH",
      ClientId: clientId,
      AuthParameters: authParams
    }));
    // Return IdToken for Authorization: Bearer <token>
    res.json({ message: "Login successful", idToken: out.AuthenticationResult.IdToken });
  } catch (e) {
    res.status(401).json({ error: e.message });
  }
});

module.exports = router;