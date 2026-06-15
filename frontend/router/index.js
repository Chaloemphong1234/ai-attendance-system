import { createRouter, createWebHistory } from "vue-router";
import Dashboard from "@/views/Dashboard.vue";
import Students from "@/views/Students.vue";
import Training from "@/views/Training.vue";
import Attendance from "@/views/Attendance.vue";

const routes = [
  {
    path: "/",
    name: "Dashboard",
    component: Dashboard,
  },
  {
    path: "/students",
    name: "Students",
    component: Students,
  },
  {
    path: "/training",
    name: "Training",
    component: Training,
  },
  {
    path: "/attendance",
    name: "Attendance",
    component: Attendance,
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
