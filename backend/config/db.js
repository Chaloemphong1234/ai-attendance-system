const mysql = require("mysql2");

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

db.connect((err) => {
  if (err) {
    console.error("❌ MySQL Connection Error: ", err.message);
    return;
  }

  console.log("✅ MySQL Connected");

  // Create tables in sequence if they do not exist
  const createStudentsTable = `
    CREATE TABLE IF NOT EXISTS students (
      id INT AUTO_INCREMENT PRIMARY KEY,
      student_code VARCHAR(20) UNIQUE NOT NULL,
      first_name VARCHAR(50) NOT NULL,
      last_name VARCHAR(50) NOT NULL,
      class_room VARCHAR(50),
      face_image VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;

  const createTrainingImagesTable = `
    CREATE TABLE IF NOT EXISTS training_images (
      id INT AUTO_INCREMENT PRIMARY KEY,
      student_id INT NOT NULL,
      image_path VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    )
  `;

  const createTrainingLogsTable = `
    CREATE TABLE IF NOT EXISTS training_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      model_version VARCHAR(50),
      accuracy FLOAT,
      loss FLOAT,
      status VARCHAR(50),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;

  const createAttendanceTable = `
    CREATE TABLE IF NOT EXISTS attendance (
      id INT AUTO_INCREMENT PRIMARY KEY,
      student_id INT NOT NULL,
      check_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      status VARCHAR(20) DEFAULT 'present',
      confidence FLOAT,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    )
  `;

  db.query(createStudentsTable, (err) => {
    if (err) {
      console.error("❌ Error creating 'students' table: ", err.message);
      return;
    }
    console.log("📂 Table 'students' is ready");

    db.query(createTrainingImagesTable, (err) => {
      if (err) {
        console.error("❌ Error creating 'training_images' table: ", err.message);
        return;
      }
      console.log("📂 Table 'training_images' is ready");

      db.query(createTrainingLogsTable, (err) => {
        if (err) {
          console.error("❌ Error creating 'training_logs' table: ", err.message);
          return;
        }
        console.log("📂 Table 'training_logs' is ready");

        db.query(createAttendanceTable, (err) => {
          if (err) {
            console.error("❌ Error creating 'attendance' table: ", err.message);
            return;
          }
          console.log("📂 Table 'attendance' is ready");
        });
      });
    });
  });
});

module.exports = db;