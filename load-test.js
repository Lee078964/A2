// load-test.js (snippets)
const axios = require("axios");
const fs = require("fs");
const FormData = require("form-data");
const API_BASE_URL = "http://<subdomain>.cab432.com:3000";
const TEST_VIDEO_FILE_PATH = "./test-video.mp4";

let idToken = "";

async function signupIfNeeded() { /* optional: call /auth/signup then /auth/confirm */ }

async function login() {
  const r = await axios.post(`${API_BASE_URL}/auth/login`, { username: "admin", password: "1234Aa!" });
  idToken = r.data.idToken;
}

async function uploadViaPresigned() {
  // 1) ask server for URL
  const meta = await axios.post(`${API_BASE_URL}/media/upload`,
    { originalName: "test-video.mp4", contentType: "video/mp4" },
    { headers: { Authorization: `Bearer ${idToken}` }});
  const { uploadUrl, video } = meta.data;

  // 2) PUT to S3 directly
  const data = fs.readFileSync(TEST_VIDEO_FILE_PATH);
  await axios.put(uploadUrl, data, { headers: { "Content-Type": "video/mp4" } });

  return video.id;
}

async function transcode(videoId) {
  await axios.post(`${API_BASE_URL}/media/transcode/${videoId}`, {}, { headers: { Authorization: `Bearer ${idToken}` }});
}

(async () => {
  await login();
  const id = await uploadViaPresigned();
  await transcode(id);
  const list = await axios.get(`${API_BASE_URL}/media/list`, { headers: { Authorization: `Bearer ${idToken}` }});
  console.log("Videos:", list.data.videos.length);
})();