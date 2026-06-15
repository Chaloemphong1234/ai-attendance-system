const db = require("../config/db");
const {
  uploadImageToEdgeImpulse,
  startTrainingJob,
  getJobStatus,
} = require("../services/edgeImpulseService");

// Start training: Ingest images to Edge Impulse and trigger retrain job
exports.train = async (req, res) => {
  // 1. Fetch all training images with student codes
  db.query(
    `
    SELECT ti.image_path, s.student_code 
    FROM training_images ti
    JOIN students s ON ti.student_id = s.id
    `,
    async (err, results) => {
      if (err) {
        return res.status(500).json(err);
      }

      if (results.length === 0) {
        return res.status(400).json({ error: "No training images found in database." });
      }

      // Create a new log record
      const modelVersion = "v_" + Date.now();
      db.query(
        "INSERT INTO training_logs (model_version, status) VALUES (?, 'uploading')",
        [modelVersion],
        async (errLog, logResult) => {
          if (errLog) return res.status(500).json(errLog);
          const logId = logResult.insertId;

          // Respond immediately that training process has started
          res.json({
            success: true,
            message: "Ingestion and training process initiated.",
            modelVersion,
            logId,
          });

          // Run the rest in background
          try {
            console.log(`[Edge Impulse Job] Uploading ${results.length} images to Ingestion API...`);
            
            // Upload images sequentially
            for (const row of results) {
              await uploadImageToEdgeImpulse(row.image_path, row.student_code);
            }

            // Update status to training
            db.query("UPDATE training_logs SET status='training' WHERE id=?", [logId]);

            // Trigger the job
            const jobRes = await startTrainingJob();
            const jobId = jobRes.jobId;

            console.log(`[Edge Impulse Job] Retrain triggered. Job ID: ${jobId}. Polling in background...`);
            
            // Start background polling
            pollJobStatus(jobId, logId);
          } catch (jobErr) {
            console.error("❌ Edge Impulse Background Error:", jobErr.message);
            db.query("UPDATE training_logs SET status='failed' WHERE id=?", [logId]);
          }
        }
      );
    }
  );
};

// Polling helper
const pollJobStatus = (jobId, logId) => {
  const interval = setInterval(async () => {
    try {
      const res = await getJobStatus(jobId);
      console.log(`[Edge Impulse Job Poller] Job ${jobId} status: ${res.status}`);

      if (res.status === "completed") {
        clearInterval(interval);
        db.query(
          "UPDATE training_logs SET status='completed', accuracy=?, loss=? WHERE id=?",
          [res.accuracy, res.loss, logId],
          (err) => {
            if (err) console.error("❌ Error updating training log success:", err.message);
            else console.log(`🎉 Training Job ${jobId} finished successfully and logged.`);
          }
        );
      } else if (res.status === "failed") {
        clearInterval(interval);
        db.query(
          "UPDATE training_logs SET status='failed' WHERE id=?",
          [logId],
          (err) => {
            if (err) console.error("❌ Error updating training log failure:", err.message);
          }
        );
      }
    } catch (err) {
      clearInterval(interval);
      console.error(`❌ Polling error for Job ${jobId}:`, err.message);
      db.query("UPDATE training_logs SET status='failed' WHERE id=?", [logId]);
    }
  }, 5000); // Check every 5 seconds
};

// Get the latest training log
exports.status = (req, res) => {
  db.query(
    "SELECT * FROM training_logs ORDER BY id DESC LIMIT 1",
    (err, results) => {
      if (err) {
        return res.status(500).json(err);
      }

      if (results.length === 0) {
        return res.json({ status: "none", message: "No training has run yet." });
      }

      res.json(results[0]);
    }
  );
};
