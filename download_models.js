const https = require("https");
const fs = require("fs");
const path = require("path");

const modelDir = path.join(__dirname, "frontend/public/models");

// Ensure directory exists
if (!fs.existsSync(modelDir)) {
  fs.mkdirSync(modelDir, { recursive: true });
}

const CDN_URL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/";
const files = [
  "tiny_face_detector_model-weights_manifest.json",
  "tiny_face_detector_model-shard1",
  "face_landmark_68_model-weights_manifest.json",
  "face_landmark_68_model-shard1",
  "face_recognition_model-weights_manifest.json",
  "face_recognition_model-shard1"
];

function downloadFile(url, dest, callback) {
  const file = fs.createWriteStream(dest);
  https.get(url, (response) => {
    if (response.statusCode !== 200) {
      callback(new Error(`Failed to download: ${response.statusCode} for ${url}`));
      return;
    }
    response.pipe(file);
    file.on("finish", () => {
      file.close(callback);
    });
  }).on("error", (err) => {
    fs.unlink(dest, () => {});
    callback(err);
  });
}

console.log("🚀 Starting Face-API.js model download...");
console.log(`📂 Destination: ${modelDir}`);

let completed = 0;

function downloadNext() {
  if (completed === files.length) {
    console.log("\n✅ All Face-API.js models downloaded successfully!");
    process.exit(0);
  }

  const filename = files[completed];
  const fileUrl = CDN_URL + filename;
  const filePath = path.join(modelDir, filename);

  process.stdout.write(`📥 Downloading [${completed + 1}/${files.length}]: ${filename} ... `);

  downloadFile(fileUrl, filePath, (err) => {
    if (err) {
      console.error(`\n❌ Error downloading ${filename}:`, err.message);
      process.exit(1);
    } else {
      console.log("Done");
      completed++;
      downloadNext();
    }
  });
}

downloadNext();
