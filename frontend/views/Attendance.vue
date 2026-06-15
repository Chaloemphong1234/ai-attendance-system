<template>
  <div class="attendance-view">
    <div class="attendance-layout">
      <!-- Camera View Area -->
      <div class="glass-card camera-card">
        <div class="card-header">
          <h3>กล้องสแกนใบหน้า (Webcam Scanner)</h3>
          <span 
            class="badge" 
            :class="isCameraOn ? 'badge-success' : 'badge-warning'"
          >
            {{ cameraStateText }}
          </span>
        </div>

        <div class="camera-container" ref="cameraContainer">
          <!-- Video element -->
          <video 
            ref="webcam" 
            autoplay 
            muted 
            playsinline 
            class="webcam-feed"
          ></video>
          
          <!-- Drawing Overlay Canvas for Face Guide Box -->
          <canvas ref="overlay" class="overlay-canvas"></canvas>

          <!-- WebSocket Proximity Alert Overlay -->
          <div v-if="capturing" class="camera-flash-overlay">
            <div class="flash-text">📸 กำลังถ่ายภาพวิเคราะห์...</div>
          </div>
          
          <!-- Loading Screen Overlay -->
          <div v-if="initializing" class="camera-overlay">
            <div class="spinner"></div>
            <p>กำลังเชื่อมต่อพอร์ตเว็บแคม...</p>
          </div>
        </div>

        <div class="camera-controls">
          <button 
            @click="toggleCamera" 
            class="btn-primary" 
            :disabled="initializing"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="btn-icon">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            <span>{{ isCameraOn ? 'ปิดกล้อง' : 'เปิดกล้องสแกน' }}</span>
          </button>
          
          <!-- Simulated trigger for testing without Arduino -->
          <button 
            @click="triggerManualCapture" 
            class="btn-secondary" 
            :disabled="!isCameraOn || capturing"
          >
            จำลองวัดระยะ (50cm)
          </button>
        </div>
      </div>

      <!-- Real-time Scan Result & Session History -->
      <div class="glass-card result-card">
        <h3>ผลการสแกนใบหน้า</h3>
        <p class="section-subtitle">บันทึกรายการสแกนใบหน้าและการประเมินโมเดล</p>

        <!-- Proximity Indicator -->
        <div class="proximity-banner glass-card" :class="{ 'triggered': proximityActive }">
          <div class="sensor-icon">📏</div>
          <div class="sensor-info">
            <span class="sensor-label">เซนเซอร์วัดระยะ Arduino R4:</span>
            <span class="sensor-val">{{ proximityText }}</span>
          </div>
        </div>

        <!-- Current Success Alert -->
        <div v-if="lastCheckIn" class="result-alert glass-card" :class="lastCheckIn.success ? 'alert-success' : 'alert-error'">
          <div class="alert-content">
            <div class="alert-face-box" :style="{ borderColor: lastCheckIn.success ? 'var(--success)' : 'var(--danger)' }">
              <img 
                v-if="lastCheckIn.student && lastCheckIn.student.face_image"
                :src="'http://localhost:5000' + lastCheckIn.student.face_image" 
                alt="Student Face" 
                class="alert-avatar"
              />
              <div v-else class="avatar-placeholder-x">👤</div>
            </div>
            <div class="alert-details">
              <div class="success-title" :class="lastCheckIn.success ? 'txt-success' : 'txt-danger'">
                {{ lastCheckIn.success ? '✅ บันทึกเข้าเรียนสำเร็จ!' : '❌ ' + lastCheckIn.message }}
              </div>
              <div class="student-name" v-if="lastCheckIn.student">
                {{ lastCheckIn.student.first_name }} {{ lastCheckIn.student.last_name }}
              </div>
              <div class="student-meta" v-if="lastCheckIn.student">
                รหัส: {{ lastCheckIn.student.student_code }} | ความมั่นใจ: {{ (lastCheckIn.confidence * 100).toFixed(1) }}%
              </div>
              <div class="time-label">เวลาประมวลผล: {{ formatTime(lastCheckIn.time) }}</div>
            </div>
          </div>
        </div>
        <div v-else class="empty-alert-box">
          <p>🚶‍♂️ เมื่อเดินเข้าระยะเซนเซอร์ 50 ซม. กล้องจะทำการถ่ายภาพใบหน้าไปคัดกรองกับฐานข้อมูลโดยอัตโนมัติ</p>
        </div>

        <div class="session-log-section">
          <h4>บันทึกเซสชันนี้ ({{ sessionLogs.length }})</h4>
          <div class="session-logs-viewport">
            <div v-if="sessionLogs.length === 0" class="no-session-logs">
              <p>ยังไม่มีรายการเช็คชื่อในรอบนี้</p>
            </div>
            <div v-else class="session-log-list">
              <div 
                v-for="(log, idx) in sessionLogs" 
                :key="idx" 
                class="session-log-item"
              >
                <div class="item-left">
                  <span class="log-time">{{ formatTime(log.time) }}</span>
                  <span class="log-info" v-if="log.student">{{ log.student.first_name }} ({{ log.student.student_code }})</span>
                  <span class="log-info text-danger" v-else>ไม่รู้จักใบหน้า</span>
                </div>
                <span 
                  class="badge" 
                  :class="log.success ? 'badge-success' : 'badge-danger'"
                >
                  {{ log.success ? 'เข้าเรียน' : 'ล้มเหลว' }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Success Toast Notification -->
    <div v-if="showToast" class="toast-success">
      <span>ยินดีต้อนรับ! {{ toastName }} เช็คชื่อสำเร็จ</span>
    </div>
  </div>
</template>

<script>
import api from "@/services/api";

export default {
  name: "Attendance",
  data() {
    return {
      initializing: false,
      isCameraOn: false,
      cameraStateText: "กล้องปิดอยู่",
      capturing: false,
      lastCheckIn: null,
      sessionLogs: [],
      showToast: false,
      toastName: "",
      toastTimer: null,
      ws: null,
      proximityActive: false,
      proximityText: "รอวัตถุเข้าระยะ...",
    };
  },
  mounted() {
    this.startCamera();
    this.connectWebSocket();
  },
  beforeUnmount() {
    this.stopCamera();
    this.disconnectWebSocket();
    if (this.toastTimer) clearTimeout(this.toastTimer);
  },
  methods: {
    // 1. WebSocket connection to receive triggers from Arduino
    connectWebSocket() {
      const socketUrl = "ws://localhost:5000";
      console.log(`🔌 Connecting to backend WebSockets at ${socketUrl}...`);
      
      try {
        this.ws = new WebSocket(socketUrl);

        this.ws.onopen = () => {
          console.log("✅ WebSocket connected to Backend");
        };

        this.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.event === "capture") {
              console.log("📢 Proximity sensor trigger received via WebSockets!");
              this.proximityActive = true;
              this.proximityText = "ตรวจพบคนในระยะ <= 50cm!";
              
              // Automatically snap photo
              this.captureSnapshot();
              
              // Reset sensor flag after 3 seconds
              setTimeout(() => {
                this.proximityActive = false;
                this.proximityText = "รอวัตถุเข้าระยะ...";
              }, 3000);
            }
          } catch (e) {
            console.error("Error parsing WebSocket message:", e);
          }
        };

        this.ws.onclose = () => {
          console.log("⚠️ WebSocket disconnected. Retrying in 5 seconds...");
          setTimeout(this.connectWebSocket, 5000);
        };

        this.ws.onerror = (err) => {
          console.error("WebSocket error:", err);
        };
      } catch (err) {
        console.error("Failed to establish WebSocket connection:", err);
      }
    },
    disconnectWebSocket() {
      if (this.ws) {
        this.ws.close();
        this.ws = null;
      }
    },
    // 2. Camera management
    async startCamera() {
      this.initializing = true;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480, facingMode: "user" },
          audio: false,
        });

        this.$refs.webcam.srcObject = stream;
        this.isCameraOn = true;
        this.cameraStateText = "กล้องพร้อมทำงาน (วัดระยะสแกน)";
        this.initializing = false;

        this.$nextTick(() => {
          this.drawFaceGuide();
        });
      } catch (err) {
        console.error("Error accessing webcam:", err);
        this.cameraStateText = "เปิดกล้องล้มเหลว";
        this.initializing = false;
        alert("ไม่สามารถเปิดใช้งานกล้องได้ โปรดอนุญาตสิทธิ์การเข้าถึงกล้อง");
      }
    },
    stopCamera() {
      const video = this.$refs.webcam;
      if (video && video.srcObject) {
        const stream = video.srcObject;
        const tracks = stream.getTracks();
        tracks.forEach((track) => track.stop());
        video.srcObject = null;
      }
      this.isCameraOn = false;
      this.cameraStateText = "กล้องปิดอยู่";
    },
    toggleCamera() {
      if (this.isCameraOn) {
        this.stopCamera();
      } else {
        this.startCamera();
      }
    },
    // 3. Draw guiding box overlay
    drawFaceGuide() {
      const canvas = this.$refs.overlay;
      const video = this.$refs.webcam;
      if (!canvas || !video) return;

      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext("2d");

      // Draw bounding guide
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "rgba(99, 102, 241, 0.4)";
      ctx.lineWidth = 2;
      ctx.setLineDash([15, 10]);
      
      // Draw centered target square (size 220x220)
      const rectX = (canvas.width - 240) / 2;
      const rectY = (canvas.height - 240) / 2;
      ctx.strokeRect(rectX, rectY, 240, 240);

      // Draw corners
      ctx.setLineDash([]);
      ctx.strokeStyle = "#6366f1";
      ctx.lineWidth = 4;
      
      // Top-left corner
      ctx.beginPath();
      ctx.moveTo(rectX - 2, rectY + 30);
      ctx.lineTo(rectX - 2, rectY - 2);
      ctx.lineTo(rectX + 30, rectY - 2);
      ctx.stroke();

      // Top-right corner
      ctx.beginPath();
      ctx.moveTo(rectX + 210, rectY - 2);
      ctx.lineTo(rectX + 242, rectY - 2);
      ctx.lineTo(rectX + 242, rectY + 30);
      ctx.stroke();

      // Bottom-left corner
      ctx.beginPath();
      ctx.moveTo(rectX - 2, rectY + 210);
      ctx.lineTo(rectX - 2, rectY + 242);
      ctx.lineTo(rectX + 30, rectY + 242);
      ctx.stroke();

      // Bottom-right corner
      ctx.beginPath();
      ctx.moveTo(rectX + 210, rectY + 242);
      ctx.lineTo(rectX + 242, rectY + 242);
      ctx.lineTo(rectX + 242, rectY + 210);
      ctx.stroke();
    },
    // 4. Capture camera snapshot, extract RGB features, and classify
    async captureSnapshot() {
      if (!this.isCameraOn || this.capturing) return;

      this.capturing = true;
      console.log("📸 Snapping photo for classification...");

      try {
        const video = this.$refs.webcam;
        
        // Create 96x96 canvas for Edge Impulse classification features extraction
        const canvas = document.createElement("canvas");
        canvas.width = 96;
        canvas.height = 96;
        const ctx = canvas.getContext("2d");
        
        // Draw the center area of the video frame to the 96x96 canvas
        // This crops to the guide box we drew on screen
        const sourceSize = 320;
        const sourceX = (video.videoWidth - sourceSize) / 2;
        const sourceY = (video.videoHeight - sourceSize) / 2;
        ctx.drawImage(video, sourceX, sourceY, sourceSize, sourceSize, 0, 0, 96, 96);

        // Get RGB pixels
        const imgData = ctx.getImageData(0, 0, 96, 96);
        const data = imgData.data;
        
        // Flat array of RGB values
        const features = [];
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          features.push(r, g, b);
        }

        // Call backend API classifier
        const res = await api.post("/attendance/check-in", { features });

        if (res.data.success) {
          const studentInfo = res.data.student;
          this.lastCheckIn = {
            success: true,
            student: studentInfo,
            time: new Date(res.data.check_time),
            confidence: res.data.confidence,
          };

          this.sessionLogs.unshift({
            success: true,
            student: studentInfo,
            time: new Date(),
          });

          // Show Toast
          this.toastName = studentInfo.first_name;
          this.showToast = true;
          if (this.toastTimer) clearTimeout(this.toastTimer);
          this.toastTimer = setTimeout(() => {
            this.showToast = false;
          }, 3000);

        } else {
          // Unrecognized or already checked in
          const studentInfo = res.data.student || null;
          this.lastCheckIn = {
            success: false,
            message: res.data.message || "ไม่พบรายชื่อในระบบ",
            student: studentInfo,
            time: new Date(),
            confidence: res.data.confidence || 0,
          };

          this.sessionLogs.unshift({
            success: false,
            student: studentInfo,
            time: new Date(),
          });
        }
      } catch (err) {
        console.error("Classification error:", err);
      } finally {
        // Cooldown before next snapshot (prevent double capture flash)
        setTimeout(() => {
          this.capturing = false;
        }, 1500);
      }
    },
    // Trigger snapshot manually (for testing when Arduino is not connected)
    triggerManualCapture() {
      this.proximityActive = true;
      this.proximityText = "จำลองคนเข้าระยะ (50cm)";
      this.captureSnapshot();
      setTimeout(() => {
        this.proximityActive = false;
        this.proximityText = "รอวัตถุเข้าระยะ...";
      }, 3000);
    },
    formatTime(date) {
      if (!date) return "";
      return date.toLocaleTimeString("th-TH", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    },
  },
};
</script>

<style scoped>
.attendance-view {
  width: 100%;
}

.attendance-layout {
  display: grid;
  grid-template-columns: 1fr 420px;
  gap: 2rem;
  align-items: start;
}

@media (max-width: 1024px) {
  .attendance-layout {
    grid-template-columns: 1fr;
  }
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.25rem;
}

/* Webcam feed */
.camera-card {
  display: flex;
  flex-direction: column;
}

.camera-container {
  aspect-ratio: 4/3;
  width: 100%;
  max-width: 640px;
  margin: 0 auto;
}

.webcam-feed {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scaleX(-1); /* Mirror view */
}

.overlay-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 5;
  transform: scaleX(-1); /* Mirror guide box */
}

.camera-flash-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 8;
  animation: flash 0.3s ease-out;
}

@keyframes flash {
  from { background: rgba(255, 255, 255, 0.8); }
  to { background: rgba(255, 255, 255, 0.2); }
}

.flash-text {
  font-size: 1.2rem;
  font-weight: 700;
  color: white;
  text-shadow: 0 0 10px rgba(0, 0, 0, 0.8);
}

.camera-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(10, 11, 16, 0.9);
  backdrop-filter: blur(8px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  color: var(--text-muted);
  z-index: 10;
}

.camera-controls {
  display: flex;
  justify-content: center;
  gap: 1rem;
  margin-top: 1.5rem;
}

.btn-icon {
  width: 18px;
  height: 18px;
}

/* Result Column */
.result-card {
  height: 580px;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

/* Proximity sensor status */
.proximity-banner {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.85rem 1.25rem;
  background: rgba(255, 255, 255, 0.02);
  border-color: var(--border);
  transition: var(--transition);
}

.proximity-banner.triggered {
  background: rgba(99, 102, 241, 0.1);
  border-color: var(--primary);
  box-shadow: 0 0 15px rgba(99, 102, 241, 0.2);
}

.sensor-icon {
  font-size: 1.25rem;
}

.sensor-info {
  display: flex;
  flex-direction: column;
}

.sensor-label {
  font-size: 0.75rem;
  color: var(--text-muted);
  font-weight: 500;
}

.sensor-val {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text-main);
}

.proximity-banner.triggered .sensor-val {
  color: var(--primary);
}

/* Alert styles */
.result-alert {
  padding: 1.25rem;
  animation: fadeIn 0.3s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.alert-success {
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.25);
  box-shadow: 0 4px 20px var(--success-glow);
}

.alert-error {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.25);
  box-shadow: 0 4px 20px var(--danger-glow);
}

.alert-content {
  display: flex;
  align-items: center;
  gap: 1.25rem;
}

.alert-face-box {
  width: 65px;
  height: 65px;
  border-radius: 10px;
  overflow: hidden;
  border: 2px solid var(--border);
  background: rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
}

.alert-avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-placeholder-x {
  font-size: 2rem;
  opacity: 0.5;
}

.success-title {
  font-weight: 700;
  font-size: 1rem;
  margin-bottom: 0.25rem;
}

.txt-success {
  color: var(--success);
}

.txt-danger {
  color: var(--danger);
}

.student-name {
  font-weight: 600;
  font-size: 1.1rem;
}

.student-meta {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.time-label {
  font-size: 0.75rem;
  color: var(--text-muted);
  margin-top: 0.25rem;
}

.empty-alert-box {
  background: rgba(15, 17, 26, 0.5);
  border: 1px dashed var(--border);
  border-radius: 12px;
  padding: 1.75rem;
  text-align: center;
  color: var(--text-muted);
  font-size: 0.85rem;
  line-height: 1.5;
}

/* Session Logs */
.session-log-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.session-log-section h4 {
  font-size: 0.95rem;
  font-weight: 600;
  text-transform: uppercase;
  color: var(--text-muted);
  letter-spacing: 0.05em;
}

.session-logs-viewport {
  flex: 1;
  background: #05060b;
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 0.75rem;
  overflow-y: auto;
}

.no-session-logs {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.2);
  font-size: 0.85rem;
}

.session-log-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.session-log-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.03);
  padding: 0.6rem 0.8rem;
  border-radius: 8px;
  font-size: 0.85rem;
}

.item-left {
  display: flex;
  gap: 0.75rem;
  align-items: center;
}

.log-time {
  font-family: monospace;
  color: var(--primary);
  font-weight: 600;
}

.log-info {
  font-weight: 500;
}

/* Spin animation */
.spinner {
  width: 36px;
  height: 36px;
  border: 3px solid rgba(99, 102, 241, 0.1);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
