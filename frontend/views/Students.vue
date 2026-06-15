<template>
  <div class="students-view">
    <div class="students-grid">
      <!-- Add Student Form -->
      <div class="glass-card form-section">
        <h3>เพิ่มข้อมูลนักศึกษาใหม่</h3>
        <p class="section-subtitle">กรอกข้อมูลและอัปโหลดภาพถ่ายตรงเพื่อใช้ในการเช็คชื่อ</p>

        <form @submit.prevent="submitForm" class="student-form">
          <div class="form-group">
            <label class="form-label">รหัสนักศึกษา</label>
            <input 
              v-model="form.student_code" 
              type="text" 
              class="form-input" 
              placeholder="เช่น 64010123" 
              required
            />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">ชื่อจริง</label>
              <input 
                v-model="form.first_name" 
                type="text" 
                class="form-input" 
                placeholder="เช่น สมชาย" 
                required
              />
            </div>
            <div class="form-group">
              <label class="form-label">นามสกุล</label>
              <input 
                v-model="form.last_name" 
                type="text" 
                class="form-input" 
                placeholder="เช่น ดีใจ" 
                required
              />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">ห้องเรียน / ชั้นปี</label>
            <input 
              v-model="form.class_room" 
              type="text" 
              class="form-input" 
              placeholder="เช่น CPE-3" 
              required
            />
          </div>

          <div class="form-group">
            <label class="form-label">ภาพถ่ายใบหน้าเริ่มต้น</label>
            <div 
              class="image-upload-box" 
              :class="{ 'has-image': imagePreview }"
              @click="triggerFileSelect"
            >
              <input 
                ref="fileInput" 
                type="file" 
                accept="image/*" 
                class="hidden-file-input" 
                @change="handleFileChange" 
                required
              />
              <div v-if="!imagePreview" class="upload-placeholder">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="upload-icon">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
                <span>คลิกเพื่ออัปโหลดรูปภาพ</span>
                <span class="upload-tip">ไฟล์ JPG, PNG (แนะนำหน้าตรง)</span>
              </div>
              <div v-else class="preview-container">
                <img :src="imagePreview" alt="Preview" class="upload-preview" />
                <div class="preview-overlay">
                  <span>เปลี่ยนรูปภาพ</span>
                </div>
              </div>
            </div>
          </div>

          <button type="submit" class="btn-primary w-100" :disabled="submitting">
            <svg v-if="submitting" class="spinner-btn" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span v-else>ลงทะเบียนนักศึกษา</span>
          </button>
        </form>
      </div>

      <!-- Student List -->
      <div class="glass-card list-section">
        <div class="list-header">
          <h3>รายชื่อนักศึกษาที่ลงทะเบียน</h3>
          <div class="search-box">
            <input 
              v-model="searchQuery" 
              type="text" 
              class="form-input search-input" 
              placeholder="ค้นหารหัสนักศึกษา หรือชื่อ..."
            />
          </div>
        </div>

        <div v-if="loading" class="loading-state">
          <div class="spinner"></div>
          <span>กำลังโหลดข้อมูล...</span>
        </div>

        <div v-else-if="filteredStudents.length === 0" class="empty-state">
          <p>ไม่พบรายชื่อนักศึกษา</p>
        </div>

        <div v-else class="table-outer">
          <div class="custom-table-container">
            <table class="custom-table">
              <thead>
                <tr>
                  <th>รูปใบหน้า</th>
                  <th>รหัสประจำตัว</th>
                  <th>ชื่อ-นามสกุล</th>
                  <th>ห้องเรียน</th>
                  <th>จัดการชุดภาพ</th>
                  <th>จัดการ</th>
                </tr>
              </thead>
              <tbody>
                <template v-for="student in filteredStudents" :key="student.id">
                  <!-- Student row -->
                  <tr @click="toggleExpand(student.id)" class="student-row" :class="{ 'is-expanded': expandedId === student.id }">
                    <td>
                      <img 
                        v-if="student.face_image" 
                        :src="'http://localhost:5000' + student.face_image" 
                        alt="Face" 
                        class="student-thumbnail"
                      />
                      <div v-else class="thumbnail-placeholder"></div>
                    </td>
                    <td class="student-code">{{ student.student_code }}</td>
                    <td class="bold-text">{{ student.first_name }} {{ student.last_name }}</td>
                    <td>{{ student.class_room }}</td>
                    <td>
                      <button class="btn-secondary-xs">
                        🖼️ ดูภาพฝึกฝน ({{ studentImagesCount[student.id] || 1 }} รูป)
                      </button>
                    </td>
                    <td @click.stop>
                      <button 
                        @click="deleteStudent(student.id)" 
                        class="btn-danger-sm"
                        title="ลบนักศึกษา"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="trash-icon">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          <line x1="10" y1="11" x2="10" y2="17" />
                          <line x1="14" y1="11" x2="14" y2="17" />
                        </svg>
                      </button>
                    </td>
                  </tr>

                  <!-- Expandable image management panel -->
                  <tr v-if="expandedId === student.id" class="expand-row">
                    <td colspan="6" class="expand-cell">
                      <div class="image-mgmt-panel">
                        <div class="panel-header">
                          <h4>📁 จัดการคลังภาพถ่ายสำหรับเทรน (Edge Impulse Dataset)</h4>
                          <span class="tip-text">* แนะนำให้อัปโหลดอย่างน้อย 5-10 รูปเพื่อความแม่นยำสูงสุด</span>
                        </div>

                        <!-- Image grid -->
                        <div class="img-grid">
                          <div 
                            v-for="img in studentImages[student.id]" 
                            :key="img.id" 
                            class="img-grid-item"
                          >
                            <img :src="'http://localhost:5000' + img.image_path" alt="Training" />
                            <button @click="deleteImage(student.id, img.id)" class="delete-img-btn" title="ลบรูปนี้">
                              ✕
                            </button>
                          </div>

                          <!-- Add extra image button card -->
                          <div class="img-grid-add" @click="triggerExtraFileSelect">
                            <input 
                              ref="extraFileInput" 
                              type="file" 
                              accept="image/*" 
                              class="hidden-file-input" 
                              @change="uploadExtraImage($event, student.id)" 
                              :disabled="uploadingExtra"
                            />
                            <span v-if="!uploadingExtra" class="plus-sign">+</span>
                            <span v-else class="spinner-xs"></span>
                            <span class="add-lbl">เพิ่มรูปภาพ</span>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import api from "@/services/api";

export default {
  name: "Students",
  data() {
    return {
      students: [],
      form: {
        student_code: "",
        first_name: "",
        last_name: "",
        class_room: "",
      },
      selectedFile: null,
      imagePreview: null,
      searchQuery: "",
      loading: true,
      submitting: false,
      expandedId: null,
      studentImages: {}, // Maps studentId to array of images
      studentImagesCount: {}, // Maps studentId to image count
      uploadingExtra: false,
    };
  },
  computed: {
    filteredStudents() {
      if (!this.searchQuery) return this.students;
      const query = this.searchQuery.toLowerCase();
      return this.students.filter((s) => {
        return (
          s.student_code.toLowerCase().includes(query) ||
          s.first_name.toLowerCase().includes(query) ||
          s.last_name.toLowerCase().includes(query) ||
          s.class_room.toLowerCase().includes(query)
        );
      });
    },
  },
  mounted() {
    this.fetchStudents();
  },
  methods: {
    async fetchStudents() {
      this.loading = true;
      try {
        const res = await api.get("/students");
        this.students = res.data;
        // Fetch training images count for all
        this.students.forEach((s) => {
          this.fetchImagesCount(s.id);
        });
      } catch (err) {
        console.error("Error fetching students:", err);
      } finally {
        this.loading = false;
      }
    },
    async fetchImagesCount(studentId) {
      try {
        const res = await api.get(`/students/${studentId}/training-images`);
        this.studentImagesCount[studentId] = res.data.length;
        if (this.expandedId === studentId) {
          this.studentImages[studentId] = res.data;
        }
      } catch (err) {
        console.error("Error getting image count:", err);
      }
    },
    async toggleExpand(studentId) {
      if (this.expandedId === studentId) {
        this.expandedId = null;
      } else {
        this.expandedId = studentId;
        // Fetch full images list for this student
        try {
          const res = await api.get(`/students/${studentId}/training-images`);
          this.studentImages[studentId] = res.data;
          this.studentImagesCount[studentId] = res.data.length;
        } catch (err) {
          console.error("Error loading images:", err);
        }
      }
    },
    triggerFileSelect() {
      this.$refs.fileInput.click();
    },
    handleFileChange(e) {
      const file = e.target.files[0];
      if (file) {
        this.selectedFile = file;
        const reader = new FileReader();
        reader.onload = (event) => {
          this.imagePreview = event.target.result;
        };
        reader.readAsDataURL(file);
      }
    },
    async submitForm() {
      if (!this.selectedFile) return;

      this.submitting = true;
      const formData = new FormData();
      formData.append("student_code", this.form.student_code);
      formData.append("first_name", this.form.first_name);
      formData.append("last_name", this.form.last_name);
      formData.append("class_room", this.form.class_room);
      formData.append("face_image", this.selectedFile);

      try {
        const res = await api.post("/students", formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });
        if (res.data.success) {
          this.form = {
            student_code: "",
            first_name: "",
            last_name: "",
            class_room: "",
          };
          this.selectedFile = null;
          this.imagePreview = null;
          this.fetchStudents();
          alert("ลงทะเบียนสำเร็จ! คลิกที่รายชื่อนักศึกษาด้านขวาเพื่อเพิ่มรูปถ่ายสำหรับฝึกฝนเพิ่มเติม");
        }
      } catch (err) {
        console.error("Error registering student:", err);
        alert("เกิดข้อผิดพลาดในการลงทะเบียนนักศึกษา");
      } finally {
        this.submitting = false;
      }
    },
    async deleteStudent(id) {
      if (confirm("คุณแน่ใจหรือไม่ที่จะลบข้อมูลนักศึกษารายนี้? การลบจะรวมถึงประวัติการเข้าเรียนและภาพถ่ายทั้งหมด")) {
        try {
          await api.delete(`/students/${id}`);
          if (this.expandedId === id) this.expandedId = null;
          this.fetchStudents();
        } catch (err) {
          console.error("Error deleting student:", err);
          alert("ไม่สามารถลบข้อมูลนักศึกษาได้");
        }
      }
    },
    triggerExtraFileSelect() {
      // Find the active file input inside loop
      const inputs = this.$refs.extraFileInput;
      if (inputs) {
        // If single, click it. If array, click the first one
        if (Array.isArray(inputs)) {
          inputs[0].click();
        } else {
          inputs.click();
        }
      }
    },
    async uploadExtraImage(e, studentId) {
      const file = e.target.files[0];
      if (!file) return;

      this.uploadingExtra = true;
      const formData = new FormData();
      formData.append("face_image", file);

      try {
        const res = await api.post(`/students/${studentId}/training-images`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        if (res.data.success) {
          // Reload student images
          const imgRes = await api.get(`/students/${studentId}/training-images`);
          this.studentImages[studentId] = imgRes.data;
          this.studentImagesCount[studentId] = imgRes.data.length;
        }
      } catch (err) {
        console.error("Error uploading training image:", err);
        alert("อัปโหลดรูปเพิ่มเติมล้มเหลว");
      } finally {
        this.uploadingExtra = false;
        // reset input
        e.target.value = "";
      }
    },
    async deleteImage(studentId, imageId) {
      if (confirm("ต้องการลบภาพฝึกฝนรูปนี้ใช่หรือไม่?")) {
        try {
          await api.delete(`/students/${studentId}/training-images/${imageId}`);
          // Reload student images
          const imgRes = await api.get(`/students/${studentId}/training-images`);
          this.studentImages[studentId] = imgRes.data;
          this.studentImagesCount[studentId] = imgRes.data.length;
        } catch (err) {
          console.error("Error deleting training image:", err);
          alert("ลบรูปภาพล้มเหลว");
        }
      }
    },
  },
};
</script>

<style scoped>
.students-view {
  width: 100%;
}

.students-grid {
  display: grid;
  grid-template-columns: 380px 1fr;
  gap: 2rem;
  align-items: start;
}

@media (max-width: 1150px) {
  .students-grid {
    grid-template-columns: 1fr;
  }
}

.section-subtitle {
  font-size: 0.85rem;
  color: var(--text-muted);
  margin-bottom: 1.5rem;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

/* File Upload styling */
.image-upload-box {
  width: 100%;
  height: 160px;
  border: 2px dashed var(--border);
  border-radius: 12px;
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  background: rgba(15, 17, 26, 0.5);
  transition: var(--transition);
  overflow: hidden;
  position: relative;
}

.image-upload-box:hover {
  border-color: var(--primary);
  background: rgba(99, 102, 241, 0.03);
}

.hidden-file-input {
  display: none;
}

.upload-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  color: var(--text-muted);
  font-size: 0.85rem;
}

.upload-icon {
  width: 32px;
  height: 32px;
  stroke-width: 1.5;
  color: var(--text-muted);
}

.upload-tip {
  font-size: 0.75rem;
  opacity: 0.7;
}

.preview-container {
  width: 100%;
  height: 100%;
  position: relative;
}

.upload-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.preview-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: var(--transition);
  color: white;
  font-weight: 500;
  font-size: 0.9rem;
}

.image-upload-box:hover .preview-overlay {
  opacity: 1;
}

.w-100 {
  width: 100%;
  justify-content: center;
}

.spinner-btn {
  width: 20px;
  height: 20px;
  animation: spin 1s linear infinite;
}

/* Student List Section */
.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.search-input {
  width: 280px;
  padding: 0.55rem 0.85rem;
}

.student-row {
  cursor: pointer;
  transition: var(--transition);
}

.student-row:hover td {
  background: rgba(99, 102, 241, 0.05) !important;
}

.student-row.is-expanded td {
  background: rgba(99, 102, 241, 0.08) !important;
  border-bottom: none;
}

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

.bold-text {
  font-weight: 600;
}

.btn-secondary-xs {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border);
  color: var(--text-muted);
  padding: 0.35rem 0.7rem;
  border-radius: 6px;
  font-size: 0.8rem;
  cursor: pointer;
  transition: var(--transition);
}

.btn-secondary-xs:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text-main);
  border-color: rgba(255, 255, 255, 0.15);
}

/* Sm buttons */
.btn-danger-sm {
  background: rgba(239, 68, 68, 0.15);
  color: var(--danger);
  border: 1px solid rgba(239, 68, 68, 0.2);
  padding: 0.4rem;
  border-radius: 8px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: var(--transition);
}

.btn-danger-sm:hover {
  background: var(--danger);
  color: white;
}

.trash-icon {
  width: 16px;
  height: 16px;
}

/* Expand panel cell */
.expand-row td {
  padding: 0 !important;
  background: rgba(10, 11, 16, 0.6) !important;
}

.expand-cell {
  border-bottom: 1px solid var(--border);
}

.image-mgmt-panel {
  padding: 1.5rem;
  animation: slideDown 0.2s ease-out;
}

@keyframes slideDown {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.panel-header h4 {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text-main);
}

.tip-text {
  font-size: 0.75rem;
  color: var(--primary);
  font-weight: 500;
}

/* Image grid inside panel */
.img-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
}

.img-grid-item {
  width: 80px;
  height: 80px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--border);
  position: relative;
}

.img-grid-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.delete-img-btn {
  position: absolute;
  top: 4px;
  right: 4px;
  background: rgba(239, 68, 68, 0.85);
  color: white;
  border: none;
  border-radius: 50%;
  width: 20px;
  height: 20px;
  font-size: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: var(--transition);
}

.delete-img-btn:hover {
  background: var(--danger);
  transform: scale(1.1);
}

.img-grid-add {
  width: 80px;
  height: 80px;
  border-radius: 8px;
  border: 2px dashed var(--border);
  background: rgba(255, 255, 255, 0.02);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: var(--transition);
  color: var(--text-muted);
}

.img-grid-add:hover {
  border-color: var(--primary);
  color: var(--primary);
  background: rgba(99, 102, 241, 0.03);
}

.plus-sign {
  font-size: 1.5rem;
  line-height: 1;
  font-weight: 300;
}

.add-lbl {
  font-size: 0.65rem;
  font-weight: 500;
  margin-top: 0.25rem;
}

/* Loading & Spinners */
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
  width: 32px;
  height: 32px;
  border: 3px solid rgba(99, 102, 241, 0.1);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.spinner-xs {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(99, 102, 241, 0.1);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.empty-state {
  text-align: center;
  padding: 4rem 0;
  color: var(--text-muted);
}
</style>
