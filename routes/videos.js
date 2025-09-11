import express from 'express';
import { v4 as uuid } from 'uuid';
import { requireAuth } from '../middleware/auth.js';
import { cfg } from '../config.js';

import { S3Client, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, QueryCommand, GetCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';

const router = express.Router();

const s3 = new S3Client({ region: cfg.region });
const ddb = new DynamoDBClient({ region: cfg.region });
const doc = DynamoDBDocumentClient.from(ddb);

// Helpers
function ddbPk(email) { return email; } // required by CAB432: partition key named 'qut-username'
function ddbSk(videoId) { return `video#${videoId}`; }

/**
 * POST /videos
 * Body: { filename, contentType }
 * Returns: { videoId, putUrl, getUrl (hint) }
 */
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { filename, contentType } = req.body || {};
    if (!filename || !contentType) {
      return res.status(400).json({ error: 'filename and contentType required' });
    }

    const videoId = uuid();
    const key = `${req.user.username}/${videoId}/${filename}`;

    // 1) Create metadata row in DynamoDB
    await doc.send(new PutCommand({
      TableName: cfg.ddbTable,
      Item: {
        'qut-username': ddbPk(req.user.email),
        sortKey: ddbSk(videoId),
        videoId,
        key,
        filename,
        contentType,
        createdAt: new Date().toISOString()
      }
    }));

    // 2) Pre-signed PUT for client upload
    const putCmd = new PutObjectCommand({
      Bucket: cfg.s3Bucket,
      Key: key,
      ContentType: contentType
    });
    const putUrl = await getSignedUrl(s3, putCmd, { expiresIn: 3600 });

    // Optional hint for fetching later
    const getCmd = new GetObjectCommand({ Bucket: cfg.s3Bucket, Key: key });
    const getUrl = await getSignedUrl(s3, getCmd, { expiresIn: 3600 });

    res.json({ videoId, putUrl, getUrl });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /videos
 * Lists current user's videos
 */
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const out = await doc.send(new QueryCommand({
      TableName: cfg.ddbTable,
      KeyConditionExpression: '#pk = :v',
      ExpressionAttributeNames: { '#pk': 'qut-username' },
      ExpressionAttributeValues: { ':v': ddbPk(req.user.email) }
    }));

    res.json({ items: out.Items ?? [] });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /videos/:id/url
 * Returns pre-signed GET URL for a video
 */
router.get('/:id/url', requireAuth, async (req, res, next) => {
  try {
    const id = req.params.id;
    const itemRes = await doc.send(new GetCommand({
      TableName: cfg.ddbTable,
      Key: { 'qut-username': ddbPk(req.user.email), sortKey: ddbSk(id) }
    }));
    const item = itemRes.Item;
    if (!item) return res.status(404).json({ error: 'Not found' });

    const getCmd = new GetObjectCommand({ Bucket: cfg.s3Bucket, Key: item.key });
    const url = await getSignedUrl(s3, getCmd, { expiresIn: 3600 });
    res.json({ url });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /videos/:id
 * Deletes both metadata and S3 object
 */
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const id = req.params.id;

    const itemRes = await doc.send(new GetCommand({
      TableName: cfg.ddbTable,
      Key: { 'qut-username': ddbPk(req.user.email), sortKey: ddbSk(id) }
    }));
    const item = itemRes.Item;
    if (!item) return res.status(404).json({ error: 'Not found' });

    await doc.send(new DeleteCommand({
      TableName: cfg.ddbTable,
      Key: { 'qut-username': ddbPk(req.user.email), sortKey: ddbSk(id) }
    }));

    await s3.send(new DeleteObjectCommand({ Bucket: cfg.s3Bucket, Key: item.key }));
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
