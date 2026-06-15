const express = require("express");
const router = express.Router();
const studentController = require("../controllers/studentController");
const upload = require("../config/multer");

// ดึงข้อมูลนักศึกษาทั้งหมด
router.get("/", studentController.getStudents);

// เพิ่มข้อมูลนักศึกษาพร้อมอัปโหลดภาพใบหน้าหลัก
router.post("/", upload.single("face_image"), studentController.addStudent);

// ลบข้อมูลนักศึกษา (และรูปทั้งหมด)
router.delete("/:id", studentController.deleteStudent);

// เพิ่มรูปภาพสำหรับเทรนเพิ่มเติม
router.post("/:id/training-images", upload.single("face_image"), studentController.uploadTrainingImage);

// ดึงรายการรูปภาพที่ใช้เทรนของนักศึกษา
router.get("/:id/training-images", studentController.getTrainingImages);

// ลบรูปภาพที่ใช้เทรนบางรูปออก
router.delete("/:id/training-images/:imageId", studentController.deleteTrainingImage);

module.exports = router;