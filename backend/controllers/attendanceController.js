const db = require("../config/db");
const { sendToArduino } = require("../services/arduinoService");
const { classifyFeatures } = require("../services/edgeImpulseService");

// Check-in a student (via Edge Impulse features array classification)
exports.checkIn = async (req, res) => {
  const { features } = req.body;

  if (!features || !Array.isArray(features)) {
    sendToArduino("error:No Face Features");
    return res.status(400).json({ error: "features array is required" });
  }

  try {
    // 1. Run classification via Edge Impulse service
    console.log(`[Edge Impulse Inference] Classifying captured face features (${features.length} values)...`);
    const classifyRes = await classifyFeatures(features);
    
    // 2. Find the highest classification score
    const results = classifyRes.results;
    if (!results || results.length === 0) {
      sendToArduino("error:Inference Fail");
      return res.status(500).json({ error: "Classification returned empty results." });
    }

    // Sort results by confidence value descending
    results.sort((a, b) => b.value - a.value);
    const bestMatch = results[0]; // { label: '640101', value: 0.85 }

    console.log(`[Edge Impulse Inference] Best match: ${bestMatch.label} (Score: ${bestMatch.value.toFixed(2)})`);

    // Match criteria: Label must not be 'unknown' and score >= 0.55 (55% confidence)
    if (bestMatch.label === "unknown" || bestMatch.value < 0.55) {
      sendToArduino("error:Not Registered");
      return res.json({
        success: false,
        message: "ไม่พบข้อมูลใบหน้าในระบบ หรือความมั่นใจต่ำเกินไป",
        bestMatch,
      });
    }

    const studentCode = bestMatch.label;
    const confidence = bestMatch.value;

    // 3. Find student in DB by code
    db.query(
      "SELECT id, student_code, first_name, last_name, class_room, face_image FROM students WHERE student_code = ?",
      [studentCode],
      (err, students) => {
        if (err) {
          sendToArduino("error:DB Error");
          return res.status(500).json(err);
        }

        if (students.length === 0) {
          sendToArduino("error:Not Registered");
          return res.status(404).json({ error: "Student not found in database, check labels" });
        }

        const student = students[0];

        // 4. Check if already checked in today
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);

        db.query(
          `
          SELECT id FROM attendance 
          WHERE student_id = ? AND check_time BETWEEN ? AND ?
          `,
          [student.id, startOfDay, endOfDay],
          (err, checkins) => {
            if (err) {
              sendToArduino("error:DB Error");
              return res.status(500).json(err);
            }

            if (checkins.length > 0) {
              // Already checked in today
              sendToArduino("error:Duplicate");
              return res.json({
                success: false,
                message: `${student.first_name} เช็คชื่อไปแล้ววันนี้`,
                student: student,
                confidence,
              });
            }

            // 5. Record new attendance
            db.query(
              "INSERT INTO attendance (student_id, status, confidence) VALUES (?, ?, ?)",
              [student.id, "present", confidence],
              (err, result) => {
                if (err) {
                  sendToArduino("error:DB Error");
                  return res.status(500).json(err);
                }

                // Notify Arduino: check_in:student_code:first_name:status
                sendToArduino(`check_in:${student.student_code}:${student.first_name}:present`);

                res.json({
                  success: true,
                  message: `เช็คชื่อสำเร็จ: ${student.first_name}!`,
                  student: student,
                  check_time: new Date(),
                  confidence,
                });
              }
            );
          }
        );
      }
    );
  } catch (err) {
    console.error("❌ Classification Error:", err.message);
    sendToArduino("error:Server Error");
    return res.status(500).json({ error: err.message });
  }
};

// Get today's attendance logs
exports.getTodayAttendance = (req, res) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  db.query(
    `
    SELECT a.id, a.check_time, a.status, a.confidence, s.student_code, s.first_name, s.last_name, s.class_room, s.face_image
    FROM attendance a
    JOIN students s ON a.student_id = s.id
    WHERE a.check_time BETWEEN ? AND ?
    ORDER BY a.check_time DESC
    `,
    [startOfDay, endOfDay],
    (err, results) => {
      if (err) {
        return res.status(500).json(err);
      }
      res.json(results);
    }
  );
};

// Get stats for Dashboard
exports.getStats = (req, res) => {
  db.query("SELECT COUNT(*) as totalStudents FROM students", (err, totalResult) => {
    if (err) return res.status(500).json(err);

    const totalStudents = totalResult[0].totalStudents;

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    db.query(
      "SELECT COUNT(*) as totalCheckedIn FROM attendance WHERE check_time BETWEEN ? AND ?",
      [startOfDay, endOfDay],
      (err, todayResult) => {
        if (err) return res.status(500).json(err);

        const totalCheckedIn = todayResult[0].totalCheckedIn;

        res.json({
          totalStudents,
          totalCheckedIn,
          totalAbsent: Math.max(0, totalStudents - totalCheckedIn),
        });
      }
    );
  });
};
