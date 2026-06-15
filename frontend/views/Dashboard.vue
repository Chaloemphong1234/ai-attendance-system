<template>
  <div class="dashboard-view">
    <!-- Stat Cards -->
    <div class="stats-grid">
      <div class="glass-card stat-card">
        <div class="stat-icon-box students-icon">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        </div>
        <div class="stat-info">
          <span class="stat-label">นักศึกษาทั้งหมด</span>
          <span class="stat-value">{{ stats.totalStudents }}</span>
        </div>
      </div>

      <div class="glass-card stat-card">
        <div class="stat-icon-box present-icon">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
        </div>
        <div class="stat-info">
          <span class="stat-label">เช็คชื่อแล้ววันนี้</span>
          <span class="stat-value text-success">{{ stats.totalCheckedIn }}</span>
        </div>
      </div>

      <div class="glass-card stat-card">
        <div class="stat-icon-box absent-icon">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
        </div>
        <div class="stat-info">
          <span class="stat-label">ยังไม่แสดงตัว</span>
          <span class="stat-value text-danger">{{ stats.totalAbsent }}</span>
        </div>
      </div>
    </div>

    <!-- Live Logs -->
    <div class="glass-card log-section">
      <div class="section-header">
        <h3>ประวัติการเช็คชื่อวันนี้ (Live Check-in Log)</h3>
        <span class="pulse-indicator">
          <span class="pulse-dot"></span> Live
        </span>
      </div>

      <div v-if="loading" class="loading-state">
        <div class="spinner"></div>
        <span>กำลังโหลดข้อมูล...</span>
      </div>

      <div v-else-if="todayLogs.length === 0" class="empty-state">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="empty-icon">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
        <p>ยังไม่มีบันทึกการเข้าเรียนในวันนี้</p>
      </div>

      <div v-else class="custom-table-container">
        <table class="custom-table">
          <thead>
            <tr>
              <th>รูปภาพ</th>
              <th>รหัสนักศึกษา</th>
              <th>ชื่อ - นามสกุล</th>
              <th>ห้องเรียน</th>
              <th>เวลาเข้าเรียน</th>
              <th>สถานะ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="log in todayLogs" :key="log.id">
              <td>
                <img 
                  v-if="log.face_image" 
                  :src="'http://localhost:5000' + log.face_image" 
                  alt="Face" 
                  class="student-thumbnail"
                />
                <div v-else class="thumbnail-placeholder"></div>
              </td>
              <td class="student-code">{{ log.student_code }}</td>
              <td>{{ log.first_name }} {{ log.last_name }}</td>
              <td>{{ log.class_room }}</td>
              <td class="time-text">{{ formatTime(log.check_in_time) }}</td>
              <td>
                <span class="badge badge-success">เช็คชื่อแล้ว</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script>
import api from "@/services/api";

export default {
  name: "Dashboard",
  data() {
    return {
      stats: {
        totalStudents: 0,
        totalCheckedIn: 0,
        totalAbsent: 0,
      },
      todayLogs: [],
      loading: true,
      pollInterval: null,
    };
  },
  mounted() {
    this.fetchData();
    // Poll data every 5 seconds to keep log feed live
    this.pollInterval = setInterval(this.fetchData, 5000);
  },
  beforeUnmount() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
    }
  },
  methods: {
    async fetchData() {
      try {
        const statsRes = await api.get("/attendance/stats");
        this.stats = statsRes.data;

        const logsRes = await api.get("/attendance/today");
        this.todayLogs = logsRes.data;
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
      } finally {
        this.loading = false;
      }
    },
    formatTime(timeStr) {
      const date = new Date(timeStr);
      return date.toLocaleTimeString("th-TH", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }) + " น.";
    },
  },
};
</script>

<style scoped>
.dashboard-view {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

/* Stat Cards */
.stat-card {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  padding: 1.75rem;
}

.stat-icon-box {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon-box svg {
  width: 28px;
  height: 28px;
}

.students-icon {
  background: rgba(99, 102, 241, 0.1);
  color: var(--primary);
  border: 1px solid rgba(99, 102, 241, 0.2);
}

.present-icon {
  background: rgba(16, 185, 129, 0.1);
  color: var(--success);
  border: 1px solid rgba(16, 185, 129, 0.2);
}

.absent-icon {
  background: rgba(239, 68, 68, 0.1);
  color: var(--danger);
  border: 1px solid rgba(239, 68, 68, 0.2);
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-label {
  font-size: 0.85rem;
  color: var(--text-muted);
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.stat-value {
  font-size: 2rem;
  font-weight: 700;
}

.text-success {
  color: var(--success);
}

.text-danger {
  color: var(--danger);
}

/* Log Section */
.log-section {
  flex: 1;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.section-header h3 {
  font-size: 1.15rem;
  font-weight: 600;
}

.pulse-indicator {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--danger);
  background: rgba(239, 68, 68, 0.08);
  border: 1px solid rgba(239, 68, 68, 0.2);
  padding: 0.25rem 0.6rem;
  border-radius: 6px;
}

.pulse-dot {
  width: 8px;
  height: 8px;
  background-color: var(--danger);
  border-radius: 50%;
  box-shadow: 0 0 0 0 var(--danger-glow);
  animation: pulse-danger 2s infinite;
}

@keyframes pulse-danger {
  0% {
    transform: scale(0.95);
    box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7);
  }
  70% {
    transform: scale(1);
    box-shadow: 0 0 0 6px rgba(239, 68, 68, 0);
  }
  100% {
    transform: scale(0.95);
    box-shadow: 0 0 0 0 rgba(239, 68, 68, 0);
  }
}

/* Student Table */
.student-thumbnail {
  width: 44px;
  height: 44px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid var(--border);
}

.thumbnail-placeholder {
  width: 44px;
  height: 44px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--border);
}

.student-code {
  font-family: monospace;
  font-weight: 600;
  color: var(--primary);
}

.time-text {
  font-family: monospace;
  color: var(--text-muted);
}

/* Loading & Empty states */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem 0;
  gap: 1rem;
  color: var(--text-muted);
}

.spinner {
  width: 36px;
  height: 36px;
  border: 3px solid rgba(99, 102, 241, 0.1);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 5rem 0;
  color: var(--text-muted);
  gap: 1rem;
}

.empty-icon {
  width: 48px;
  height: 48px;
  stroke-width: 1.5;
  opacity: 0.5;
}
</style>
