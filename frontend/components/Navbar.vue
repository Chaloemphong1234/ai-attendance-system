<template>
  <header class="navbar">
    <div class="page-title">
      <h2>{{ currentRouteName }}</h2>
    </div>
    <div class="navbar-right">
      <div class="time-display">{{ formattedTime }}</div>
    </div>
  </header>
</template>

<script>
export default {
  name: "Navbar",
  data() {
    return {
      currentTime: new Date(),
      timer: null,
    };
  },
  computed: {
    currentRouteName() {
      // Map route names to Thai language for a more localized user experience
      const nameMap = {
        Dashboard: "แดชบอร์ดสรุปผล (Dashboard)",
        Students: "จัดการข้อมูลนักศึกษา (Students)",
        Training: "เทรนใบหน้านักศึกษา (Model Training)",
        Attendance: "เช็คชื่อด้วยใบหน้า Real-time (Check-in)",
      };
      return nameMap[this.$route.name] || this.$route.name || "ระบบเช็คชื่อใบหน้า";
    },
    formattedTime() {
      return this.currentTime.toLocaleTimeString("th-TH", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    },
  },
  mounted() {
    this.timer = setInterval(() => {
      this.currentTime = new Date();
    }, 1000);
  },
  beforeUnmount() {
    if (this.timer) {
      clearInterval(this.timer);
    }
  },
};
</script>

<style scoped>
.navbar {
  height: 80px;
  background: rgba(10, 11, 16, 0.4);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 2rem;
  width: 100%;
}

.page-title h2 {
  font-size: 1.35rem;
  font-weight: 600;
  margin-bottom: 0;
  background: linear-gradient(135deg, #ffffff 40%, var(--primary) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.navbar-right {
  display: flex;
  align-items: center;
  gap: 1.5rem;
}

.time-display {
  font-family: monospace;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--primary);
  background: rgba(99, 102, 241, 0.05);
  border: 1px solid rgba(99, 102, 241, 0.15);
  padding: 0.4rem 0.8rem;
  border-radius: 8px;
  box-shadow: 0 0 10px rgba(99, 102, 241, 0.05);
}
</style>
