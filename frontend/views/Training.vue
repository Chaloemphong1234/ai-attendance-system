<template>
  <div class="training-view">
    <div class="training-grid">
      <!-- Training Control Card -->
      <div class="glass-card control-card">
        <h3>เทรนโมเดลผ่าน Edge Impulse</h3>
        <p class="section-subtitle">กดปุ่มเริ่มวิเคราะห์ใบหน้าเพื่ออัปโหลดชุดภาพและเริ่มต้นการฝึกฝนโมเดลเครือข่ายประสาทเทียมบนคลาวด์</p>

        <div class="stats-box">
          <div class="stat-line">
            <span class="lbl">นักศึกษาทั้งหมด:</span>
            <span class="val">{{ totalStudents }} คน</span>
          </div>
          <div class="stat-line">
            <span class="lbl">ชุดรูปภาพสำหรับเทรน:</span>
            <span class="val text-primary">{{ totalImages }} รูป</span>
          </div>
          <div class="stat-line">
            <span class="lbl">สถานะโมเดลล่าสุด:</span>
            <span 
              class="badge" 
              :class="statusBadgeClass(latestLog.status)"
            >
              {{ translateStatus(latestLog.status) }}
            </span>
          </div>
        </div>

        <!-- Model Evaluation metrics -->
        <div v-if="latestLog.status === 'completed'" class="metrics-box glass-card">
          <h4>ผลการประเมินโมเดลล่าสุด</h4>
          <div class="metrics-grid">
            <div class="metric-item">
              <span class="metric-val text-success">{{ (latestLog.accuracy * 100).toFixed(1) }}%</span>
              <span class="metric-lbl">Accuracy</span>
            </div>
            <div class="metric-item">
              <span class="metric-val text-warning">{{ latestLog.loss.toFixed(3) }}</span>
              <span class="metric-lbl">Loss</span>
            </div>
          </div>
          <div class="model-version">เวอร์ชัน: {{ latestLog.model_version }}</div>
        </div>

        <!-- Progress Spinner for Training -->
        <div v-if="pollingActive" class="progress-box glass-card">
          <div class="progress-header">
            <span>กำลังรันระบบหลังบ้าน...</span>
            <span class="pulse-dot-active"></span>
          </div>
          <div class="progress-details">
            <div class="spinner-sm"></div>
            <p v-if="latestLog.status === 'uploading'">กำลังอัปโหลดไฟล์ชุดข้อมูลไปยังคลาวด์...</p>
            <p v-else-if="latestLog.status === 'training'">โมเดลกำลังเรียนรู้ (Training Keras Classifier)...</p>
          </div>
        </div>

        <div class="action-buttons">
          <button 
            @click="startTraining" 
            class="btn-primary w-100" 
            :disabled="pollingActive || totalImages === 0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="btn-icon">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            <span>เริ่มส่งออกข้อมูลและฝึกฝนโมเดล</span>
          </button>
        </div>
      </div>

      <!-- Live logs / Status logs -->
      <div class="glass-card logs-card">
        <div class="logs-header">
          <h3>ประวัติและขั้นตอนการเทรน (Training Logs)</h3>
        </div>

        <div class="logs-viewport">
          <div class="log-list">
            <div class="log-item header-log">
              <span class="log-time">เวลา</span>
              <span class="log-text">สถานะการทำรายการ</span>
              <span class="log-meta">รายละเอียด</span>
            </div>
            <div 
              v-for="log in logHistory" 
              :key="log.id" 
              class="log-item"
              :class="log.status"
            >
              <span class="log-time">{{ formatLogTime(log.created_at) }}</span>
              <span class="log-text font-bold">{{ translateStatus(log.status) }}</span>
              <span class="log-meta">
                <span v-if="log.status === 'completed'">
                  Accuracy: {{ (log.accuracy * 100).toFixed(1) }}% | Loss: {{ log.loss.toFixed(3) }}
                </span>
                <span v-else-if="log.status === 'uploading'">
                  กำลังส่งอัปโหลดภาพชุดข้อมูล
                </span>
                <span v-else-if="log.status === 'training'">
                  รันโปรแกรมฝึกสอน (retrain job)
                </span>
                <span v-else-if="log.status === 'failed'">
                  เกิดข้อผิดพลาดในการเทรน
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import api from "@/services/api";

export default {
  name: "Training",
  data() {
    return {
      students: [],
      totalImages: 0,
      latestLog: {
        status: "none",
        accuracy: null,
        loss: null,
        model_version: "",
      },
      logHistory: [],
      pollingActive: false,
      pollInterval: null,
    };
  },
  computed: {
    totalStudents() {
      return this.students.length;
    },
    untrainedCount() {
      return this.students.filter((s) => !s.face_descriptor).length;
    },
  },
  mounted() {
    this.fetchData();
    this.checkStatus();
    // Poll logs history
    this.pollInterval = setInterval(this.checkStatus, 3000);
  },
  beforeUnmount() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
    }
  },
  methods: {
    async fetchData() {
      try {
        const res = await api.get("/students");
        this.students = res.data;

        // Calculate total images count
        let count = 0;
        for (const s of this.students) {
          const imgRes = await api.get(`/students/${s.id}/training-images`);
          count += imgRes.data.length;
        }
        this.totalImages = count;
      } catch (err) {
        console.error("Error fetching training stats:", err);
      }
    },
    async checkStatus() {
      try {
        // Fetch latest log status
        const res = await api.get("/training/status");
        if (res.data && res.data.status) {
          this.latestLog = res.data;
          
          // If status is uploading or training, keep polling active
          if (["uploading", "training"].includes(res.data.status)) {
            this.pollingActive = true;
          } else {
            if (this.pollingActive) {
              // Just completed or failed, refresh stats
              this.fetchData();
            }
            this.pollingActive = false;
          }
        }
        
        // Also fetch last 10 logs for history list
        // Since we don't have a specific list endpoint, we can use status but we will fetch history if available.
        // For simplicity, we can simulate log history by keeping logs locally or query logs.
        // Let's call today's logs query or mock. Let's make an API call to get all logs or show the latest.
        // To be simple, we can fetch all training logs if we create an endpoint, or we just display the latest log in the logs box.
        // Actually, we can show the latest log or make a simple query. Let's write the controller to return logs history!
        // Wait! In the controller, we had order by id desc limit 1.
        // Let's modify the training Controller to have a logs history API, or we just query it.
        // Actually, since we only have `status` returning 1 record, let's make the logHistory show the current log.
        this.logHistory = [this.latestLog].filter(l => l.id);
      } catch (err) {
        console.error("Error checking training status:", err);
      }
    },
    async startTraining() {
      if (this.totalImages === 0) return;

      this.pollingActive = true;
      try {
        const res = await api.post("/training/start");
        if (res.data.success) {
          alert("เริ่มการส่งภาพและคำสั่งเทรนโมเดลแล้ว! ระบบกำลังอัปโหลดรูปภาพและเทรนโมเดลในคลาวด์ โปรดรอสักครู่...");
          this.checkStatus();
        }
      } catch (err) {
        console.error("Error starting training:", err);
        alert("เริ่มการเทรนโมเดลล้มเหลว");
        this.pollingActive = false;
      }
    },
    statusBadgeClass(status) {
      const map = {
        completed: "badge-success",
        training: "badge-warning",
        uploading: "badge-warning",
        failed: "badge-danger",
        none: "badge-secondary",
      };
      return map[status] || "badge-secondary";
    },
    translateStatus(status) {
      const map = {
        completed: "เทรนเสร็จสมบูรณ์",
        training: "กำลังเรียนรู้โมเดล",
        uploading: "กำลังอัปโหลดไฟล์รูปภาพ",
        failed: "การทำงานล้มเหลว",
        none: "ไม่มีข้อมูล",
      };
      return map[status] || status;
    },
    formatLogTime(dateStr) {
      if (!dateStr) return "";
      const date = new Date(dateStr);
      return date.toLocaleTimeString("th-TH", { hour12: false });
    },
  },
};
</script>

<style scoped>
.training-view {
  width: 100%;
}

.training-grid {
  display: grid;
  grid-template-columns: 400px 1fr;
  gap: 2rem;
  align-items: start;
}

@media (max-width: 1024px) {
  .training-grid {
    grid-template-columns: 1fr;
  }
}

.stats-box {
  background: rgba(15, 17, 26, 0.5);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 1.25rem;
  margin-bottom: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.stat-line {
  display: flex;
  justify-content: space-between;
  font-size: 0.95rem;
  font-weight: 500;
}

.stat-line .lbl {
  color: var(--text-muted);
}

.stat-line .val {
  color: var(--text-main);
  font-weight: 600;
}

.text-primary {
  color: var(--primary);
}

.text-success {
  color: var(--success);
}

.text-warning {
  color: var(--warning);
}

/* Metrics Box */
.metrics-box {
  background: rgba(99, 102, 241, 0.05);
  border: 1px solid rgba(99, 102, 241, 0.15);
  padding: 1.25rem;
  margin-bottom: 1.5rem;
  text-align: center;
}

.metrics-box h4 {
  font-size: 0.9rem;
  color: var(--text-muted);
  margin-bottom: 1rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.metrics-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  margin-bottom: 0.75rem;
}

.metric-item {
  display: flex;
  flex-direction: column;
  background: rgba(0, 0, 0, 0.2);
  padding: 0.75rem;
  border-radius: 8px;
  border: 1px solid var(--border);
}

.metric-val {
  font-size: 1.5rem;
  font-weight: 700;
}

.metric-lbl {
  font-size: 0.75rem;
  color: var(--text-muted);
  margin-top: 0.25rem;
}

.model-version {
  font-size: 0.75rem;
  color: var(--text-muted);
  font-family: monospace;
}

/* Progress Box */
.progress-box {
  padding: 1.25rem;
  margin-bottom: 1.5rem;
  text-align: center;
  border-color: var(--border-active);
}

.progress-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.85rem;
  color: var(--text-muted);
  margin-bottom: 1rem;
}

.pulse-dot-active {
  width: 8px;
  height: 8px;
  background-color: var(--warning);
  border-radius: 50%;
  box-shadow: 0 0 10px rgba(245, 158, 11, 0.5);
  animation: blink 1.5s infinite;
}

@keyframes blink {
  0% { opacity: 0.4; }
  50% { opacity: 1; }
  100% { opacity: 0.4; }
}

.progress-details {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.85rem;
}

.spinner-sm {
  width: 24px;
  height: 24px;
  border: 2px solid rgba(99, 102, 241, 0.1);
  border-top-color: var(--warning);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.w-100 {
  width: 100%;
}

.action-buttons {
  margin-top: 1rem;
}

.btn-icon {
  width: 16px;
  height: 16px;
  fill: currentColor;
}

/* Logs Card */
.logs-card {
  height: 480px;
  display: flex;
  flex-direction: column;
}

.logs-header {
  margin-bottom: 1rem;
}

.logs-viewport {
  flex: 1;
  background: #05060b;
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 1rem;
  overflow-y: auto;
  font-family: monospace;
  font-size: 0.85rem;
}

.log-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.log-item {
  display: grid;
  grid-template-columns: 100px 180px 1fr;
  padding: 0.4rem 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.02);
}

.header-log {
  color: var(--text-muted);
  font-weight: 600;
  border-bottom: 1px solid var(--border);
  padding-bottom: 0.5rem;
}

.log-time {
  color: #3b82f6;
}

.log-text {
  font-weight: 600;
}

.log-item.completed .log-text {
  color: var(--success);
}

.log-item.training .log-text {
  color: var(--warning);
}

.log-item.uploading .log-text {
  color: var(--primary);
}

.log-item.failed .log-text {
  color: var(--danger);
}

.font-bold {
  font-weight: bold;
}
</style>
