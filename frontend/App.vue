<template>
  <div class="app-layout">
    <Sidebar />
    <main class="main-content">
      <Navbar />
      <div class="view-viewport">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </div>
    </main>
  </div>
</template>

<script>
import Sidebar from "@/components/Sidebar.vue";
import Navbar from "@/components/Navbar.vue";

export default {
  name: "App",
  components: {
    Sidebar,
    Navbar,
  },
};
</script>

<style scoped>
.app-layout {
  display: flex;
  min-height: 100vh;
  background-color: var(--bg-darker);
}

.main-content {
  flex: 1;
  margin-left: 260px; /* Match sidebar width */
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  transition: var(--transition);
}

.view-viewport {
  flex: 1;
  padding: 2rem;
  overflow-y: auto;
}

/* Page transitions */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 768px) {
  .main-content {
    margin-left: 0;
  }
}
</style>
