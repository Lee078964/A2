// config/cloudConfig.js
const { SSMClient, GetParameterCommand } = require("@aws-sdk/client-ssm");
const { SecretsManagerClient, GetSecretValueCommand } = require("@aws-sdk/client-secrets-manager");

const region = process.env.AWS_REGION || "ap-southeast-2";
const ssm = new SSMClient({ region });
const secrets = new SecretsManagerClient({ region });

// Helper to fetch one plain parameter
async function getParam(name) {
  const { Parameter } = await ssm.send(new GetParameterCommand({ Name: name, WithDecryption: false }));
  return Parameter.Value;
}

// Helper to fetch secret JSON
async function getSecretJSON(name) {
  const { SecretString } = await secrets.send(new GetSecretValueCommand({ SecretId: name }));
  return JSON.parse(SecretString);
}

async function loadConfig() {
  const APP_BASE_URL = await getParam(process.env.P_APP_BASE_URL);         // e.g. /n1234567/APP_BASE_URL
  const S3_BUCKET_VIDEOS = await getParam(process.env.P_S3_BUCKET_VIDEOS); // e.g. /n1234567/S3_BUCKET_VIDEOS
  const DDB_TABLE_VIDEOS = await getParam(process.env.P_DDB_TABLE_VIDEOS); // e.g. /n1234567/DDB_TABLE_VIDEOS

  let COGNITO_CLIENT_SECRET = null;
  if (process.env.SECRET_COGNITO) {
    const s = await getSecretJSON(process.env.SECRET_COGNITO); // e.g. n1234567-cognito-client-secret
    COGNITO_CLIENT_SECRET = s.clientSecret;
  }

  return { APP_BASE_URL, S3_BUCKET_VIDEOS, DDB_TABLE_VIDEOS, COGNITO_CLIENT_SECRET };
}

module.exports = { loadConfig };
