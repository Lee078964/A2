// routes/videos.js
const express = require("express");
const path = require("path");
const { execFile } = require("child_process");
const { S3Client, PutObjectCommand, GetObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { saveNewVideo, getUsersVideos, getVideoForUser, markTranscoded } = require("../db");
const { loadConfig } = require("../config/cloudConfig");
const fs = require("fs").promises;

const theMediaRouter = express.Router();
const region = process.env.AWS_REGION || "ap-southeast-2";
const s3 = new S3Client({ region });

// 1) Ask server for a pre-signed URL to upload a new video
theMediaRouter.post("/upload", async (req, res) => {
  try {
    const { S3_BUCKET_VIDEOS } = await loadConfig();
    const uniqueFiledId = Date.now().toString();
    const originalName = req.body?.originalName || `video_${uniqueFiledId}.mp4`;
    const storedKey = `raw/${req.user.username}/${uniqueFiledId}_${originalName}`;

    const putUrl = await getSignedUrl(s3, new PutObjectCommand({
      Bucket: S3_BUCKET_VIDEOS,
      Key: storedKey,
      ContentType: req.body?.contentType || "application/octet-stream"
    }), { expiresIn: 900 });

    const videosMetadata = {
      id: uniqueFiledId,
      s3Key: storedKey,
      originalName,
      ownerUsername: req.user.username,
      uploadDate: new Date().toISOString(),
      status: "awaiting-upload", // client will upload after receiving this URL
      transcoded: false,
      formats: []
    };

    await saveNewVideo(videosMetadata);
    res.json({ message: "Pre-signed URL generated", uploadUrl: putUrl, video: videosMetadata });
  } catch (err) {
    console.error("Upload URL error:", err);
    res.status(500).json({ error: "Failed to generate upload URL." });
  }
});

// 2) List videos
theMediaRouter.get("/list", async (req, res) => {
  try {
    const allUserVideos = await getUsersVideos(req.user.username);
    res.json({ videos: allUserVideos });
  } catch (error) {
    console.error("List error:", error);
    res.status(500).json({ error: "Could not retrieve your video list." });
  }
});

// 3) Download link via pre-signed GET
theMediaRouter.get("/download/:videoId", async (req, res) => {
  try {
    const { S3_BUCKET_VIDEOS } = await loadConfig();
    const videoData = await getVideoForUser(req.params.videoId, req.user.username);
    if (!videoData) return res.status(404).json({ error: "Video not found" });

    const key = videoData.transcoded && videoData.formats?.length
      ? `transcoded/${req.user.username}/${videoData.formats.slice(-1)[0].file}`
      : videoData.s3Key;

    const getUrl = await getSignedUrl(s3, new GetObjectCommand({ Bucket: S3_BUCKET_VIDEOS, Key: key }), { expiresIn: 900 });
    res.json({ downloadUrl: getUrl, suggestedName: videoData.originalName });
  } catch (error) {
    console.error("Download error:", error);
    res.status(500).json({ error: "Failed to create download link." });
  }
});

// 4) Transcode to 720p
theMediaRouter.post("/transcode/:videoId", async (req, res) => {
  try {
    const { S3_BUCKET_VIDEOS } = await loadConfig();
    const videoData = await getVideoForUser(req.params.videoId, req.user.username);
    if (!videoData) return res.status(404).json({ error: "Video not found" });

    const inputTmp = path.join("/tmp", `${videoData.id}_input`);
    const outputTmp = path.join("/tmp", `${videoData.id}_720p.mp4`);
    const outputKey = `transcoded/${req.user.username}/${videoData.id}_720p.mp4`;

    // Download original from S3 to /tmp
    const getUrl = await getSignedUrl(s3, new GetObjectCommand({ Bucket: S3_BUCKET_VIDEOS, Key: videoData.s3Key }), { expiresIn: 300 });
    const fetched = await fetch(getUrl);
    const arrayBuf = await fetched.arrayBuffer();
    await fs.writeFile(inputTmp, Buffer.from(arrayBuf));

    // Run ffmpeg
    await new Promise((resolve, reject) => {
      execFile("ffmpeg", ["-y", "-i", inputTmp, "-vf", "scale=-2:720", "-c:v", "libx264", "-preset", "slow", "-crf", "23", outputTmp],
        (err) => err ? reject(err) : resolve());
    });

    // Upload transcoded to S3
    const outBuf = await fs.readFile(outputTmp);
    await s3.send(new PutObjectCommand({
      Bucket: S3_BUCKET_VIDEOS,
      Key: outputKey,
      Body: outBuf,
      ContentType: "video/mp4"
    }));

    // Update metadata in DynamoDB
    await markTranscoded(req.user.username, videoData.id, { name: "720p", file: `${videoData.id}_720p.mp4`, createdAt: new Date().toISOString() });

    res.json({ message: "Transcode completed successfully", format: "720p" });
  } catch (error) {
    console.error("Transcode error:", error);
    res.status(500).json({ error: "Transcode failed." });
  }
});

module.exports = theMediaRouter;
