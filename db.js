// db.js
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, PutCommand, QueryCommand, GetCommand, UpdateCommand } = require("@aws-sdk/lib-dynamodb");
const { loadConfig } = require("./config/cloudConfig");

const region = process.env.AWS_REGION || "ap-southeast-2";
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region }));

async function saveNewVideo(video) {
  const { DDB_TABLE_VIDEOS } = await loadConfig();
  await ddb.send(new PutCommand({
    TableName: DDB_TABLE_VIDEOS,
    Item: {
      "qut-username": video.ownerUsername,
      videoId: video.id,
      ...video
    }
  }));
  return video;
}

async function getUsersVideos(username) {
  const { DDB_TABLE_VIDEOS } = await loadConfig();
  const out = await ddb.send(new QueryCommand({
    TableName: DDB_TABLE_VIDEOS,
    KeyConditionExpression: "#u = :u",
    ExpressionAttributeNames: { "#u": "qut-username" },
    ExpressionAttributeValues: { ":u": username }
  }));
  return out.Items || [];
}

async function getVideoForUser(videoId, username) {
  const { DDB_TABLE_VIDEOS } = await loadConfig();
  const out = await ddb.send(new GetCommand({
    TableName: DDB_TABLE_VIDEOS,
    Key: { "qut-username": username, videoId }
  }));
  return out.Item || null;
}

async function markTranscoded(username, videoId, formatObj) {
  const { DDB_TABLE_VIDEOS } = await loadConfig();
  await ddb.send(new UpdateCommand({
    TableName: DDB_TABLE_VIDEOS,
    Key: { "qut-username": username, videoId },
    UpdateExpression: "SET transcoded = :t, formats = list_append(if_not_exists(formats, :empty), :f)",
    ExpressionAttributeValues: {
      ":t": true,
      ":empty": [],
      ":f": [formatObj]
    }
  }));
}

module.exports = { saveNewVideo, getUsersVideos, getVideoForUser, markTranscoded };
