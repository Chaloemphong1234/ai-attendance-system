require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const http = require("http");
const WebSocket = require("ws");
const { arduinoEvents } = require("./services/arduinoService");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

require("./config/db");

const studentsRoute = require("./routes/students");
const attendanceRoute = require("./routes/attendance");
const trainingRoute = require("./routes/training");

app.use("/students", studentsRoute);
app.use("/attendance", attendanceRoute);
app.use("/training", trainingRoute);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "AI Attendance Backend Running with Edge Impulse Integration",
  });
});

const PORT = process.env.PORT || 5000;

// Wrap Express in an HTTP Server to attach WebSockets
const server = http.createServer(app);

// Setup WebSocket Server
const wss = new WebSocket.Server({ server });

wss.on("connection", (ws) => {
  console.log("🔌 WebSocket client connected (Vue Frontend)");
  
  ws.on("close", () => {
    console.log("🔌 WebSocket client disconnected");
  });
});

// Helper to broadcast message to all connected clients (e.g. Vue frontend)
const broadcastCapture = () => {
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({ event: "capture" }));
    }
  });
};

// Listen to Arduino proximity trigger event
arduinoEvents.on("trigger_capture", () => {
  console.log("📢 Proximity sensor triggered. Broadcasting capture event to web browser...");
  broadcastCapture();
});

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});