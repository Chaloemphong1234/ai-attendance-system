const express = require("express");
const router = express.Router();
const attendanceController = require("../controllers/attendanceController");

// ทำรายการเช็คชื่อ (รับ student_code)
router.post("/check-in", attendanceController.checkIn);

// ดึงรายการประวัติเช็คชื่อของวันนี้
router.get("/today", attendanceController.getTodayAttendance);

// ดึงข้อมูลสถิติภาพรวมสำหรับ Dashboard
router.get("/stats", attendanceController.getStats);

module.exports = router;
