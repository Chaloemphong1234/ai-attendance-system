const db = require("../config/db");
const fs = require("fs");
const path = require("path");

// Get all students
exports.getStudents = (req, res) => {
  db.query("SELECT * FROM students ORDER BY id DESC", (err, result) => {
    if (err) {
      return res.status(500).json(err);
    }
    res.json(result);
  });
};

// Add a new student
exports.addStudent = (req, res) => {
  const { student_code, first_name, last_name, class_room } = req.body;
  const face_image = req.file ? "/uploads/" + req.file.filename : null;

  db.query(
    "INSERT INTO students (student_code, first_name, last_name, class_room, face_image) VALUES (?, ?, ?, ?, ?)",
    [student_code, first_name, last_name, class_room, face_image],
    (err, result) => {
      if (err) {
        if (req.file) fs.unlink(req.file.path, () => {});
        return res.status(500).json(err);
      }

      const studentId = result.insertId;

      // If there is an image, also save to training_images table as the first training image
      if (face_image) {
        db.query(
          "INSERT INTO training_images (student_id, image_path) VALUES (?, ?)",
          [studentId, face_image],
          (err2) => {
            if (err2) {
              console.error("⚠️ Failed to add to training_images:", err2.message);
            }
          }
        );
      }

      res.json({ success: true, id: studentId });
    }
  );
};

// Delete a student and all associated training images from disk and DB
exports.deleteStudent = (req, res) => {
  const studentId = req.params.id;

  // 1. Find all training images to delete them from disk
  db.query("SELECT image_path FROM training_images WHERE student_id = ?", [studentId], (err, imgResults) => {
    if (err) return res.status(500).json(err);

    // Delete files from disk
    imgResults.forEach((row) => {
      const imgPath = path.join(__dirname, "..", row.image_path);
      fs.unlink(imgPath, (unlinkErr) => {
        if (unlinkErr) console.warn("⚠️ Could not delete training image file:", unlinkErr.message);
      });
    });

    // Delete main profile image if different/not in training_images
    db.query("SELECT face_image FROM students WHERE id = ?", [studentId], (err2, studentResult) => {
      if (!err2 && studentResult.length > 0 && studentResult[0].face_image) {
        const faceImgPath = path.join(__dirname, "..", studentResult[0].face_image);
        fs.unlink(faceImgPath, () => {});
      }

      // Delete student from DB (Cascade deletes training_images and attendance records in MySQL)
      db.query("DELETE FROM students WHERE id = ?", [studentId], (err3) => {
        if (err3) return res.status(500).json(err3);
        res.json({ success: true });
      });
    });
  });
};

// Upload additional training image for a student
exports.uploadTrainingImage = (req, res) => {
  const studentId = req.params.id;
  const image_path = req.file ? "/uploads/" + req.file.filename : null;

  if (!image_path) {
    return res.status(400).json({ error: "No image file provided" });
  }

  db.query(
    "INSERT INTO training_images (student_id, image_path) VALUES (?, ?)",
    [studentId, image_path],
    (err, result) => {
      if (err) {
        if (req.file) fs.unlink(req.file.path, () => {});
        return res.status(500).json(err);
      }
      res.json({ success: true, id: result.insertId, image_path });
    }
  );
};

// Get all training images for a student
exports.getTrainingImages = (req, res) => {
  const studentId = req.params.id;
  db.query("SELECT * FROM training_images WHERE student_id = ?", [studentId], (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
};

// Delete a specific training image
exports.deleteTrainingImage = (req, res) => {
  const imageId = req.params.imageId;
  db.query("SELECT image_path FROM training_images WHERE id = ?", [imageId], (err, results) => {
    if (err) return res.status(500).json(err);

    if (results.length > 0) {
      const imgPath = path.join(__dirname, "..", results[0].image_path);
      fs.unlink(imgPath, (unlinkErr) => {
        if (unlinkErr) console.warn("⚠️ Could not delete image file:", unlinkErr.message);
      });
    }

    db.query("DELETE FROM training_images WHERE id = ?", [imageId], (err2) => {
      if (err2) return res.status(500).json(err2);
      res.json({ success: true });
    });
  });
};