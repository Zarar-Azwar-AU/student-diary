-- Student Diary demo schema.
-- Extra tables beyond the requested core set:
--   teacher_assignments, school_settings, announcement_acknowledgments, attachment_chunks
-- attachment_chunks holds base64 image pieces because a D1 statement is limited to 100KB
-- and a 1MB image does not fit in one row write. Production should use object storage (R2).

CREATE TABLE school_settings (
  id TEXT PRIMARY KEY,
  school_name TEXT NOT NULL,
  academic_year TEXT NOT NULL,
  term_label TEXT NOT NULL,
  ready INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL,
  status TEXT NOT NULL,
  initials TEXT NOT NULL,
  class_id TEXT,
  student_number TEXT,
  listed_in_demo INTEGER NOT NULL DEFAULT 0,
  preferences_json TEXT NOT NULL DEFAULT '{"timeStyle":"medium"}',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE classes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  grade_label TEXT NOT NULL,
  room TEXT NOT NULL,
  lead_teacher_id TEXT NOT NULL,
  schedule_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE teacher_assignments (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL,
  class_id TEXT NOT NULL,
  is_lead INTEGER NOT NULL DEFAULT 0,
  UNIQUE (teacher_id, class_id)
);

CREATE TABLE guardian_links (
  id TEXT PRIMARY KEY,
  parent_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  relationship TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (parent_id, student_id)
);

CREATE TABLE homework (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  teacher_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  title TEXT NOT NULL,
  instructions TEXT NOT NULL,
  due_at TEXT NOT NULL,
  lifecycle TEXT NOT NULL,
  has_image INTEGER NOT NULL DEFAULT 0,
  image_name TEXT,
  image_mime TEXT,
  image_bytes INTEGER,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE homework_status (
  id TEXT PRIMARY KEY,
  homework_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  state TEXT NOT NULL,
  completed_at TEXT,
  flag_reason TEXT,
  updated_at TEXT NOT NULL,
  UNIQUE (homework_id, student_id)
);

CREATE TABLE homework_comments (
  id TEXT PRIMARY KEY,
  homework_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  author_id TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE attendance (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  date TEXT NOT NULL,
  status TEXT NOT NULL,
  note TEXT,
  recorded_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (class_id, student_id, date)
);

CREATE TABLE progress_notes (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  teacher_id TEXT NOT NULL,
  class_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE meetings (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  student_id TEXT NOT NULL,
  parent_id TEXT NOT NULL,
  teacher_id TEXT NOT NULL,
  scheduled_by TEXT NOT NULL,
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  location TEXT NOT NULL,
  agenda TEXT NOT NULL,
  response TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE announcements (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL,
  class_id TEXT,
  author_id TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  requires_ack INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE announcement_acknowledgments (
  id TEXT PRIMARY KEY,
  announcement_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  student_id TEXT,
  signed_name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (announcement_id, user_id, student_id)
);

CREATE TABLE notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  href TEXT,
  read_at TEXT,
  delivery_label TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE audit_events (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  detail_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE attachment_chunks (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  seq INTEGER NOT NULL,
  data TEXT NOT NULL,
  UNIQUE (owner_id, seq)
);

CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_homework_class ON homework(class_id);
CREATE INDEX idx_homework_status_student ON homework_status(student_id);
CREATE INDEX idx_comments_thread ON homework_comments(homework_id, student_id);
CREATE INDEX idx_attendance_class_date ON attendance(class_id, date);
CREATE INDEX idx_attendance_student ON attendance(student_id);
CREATE INDEX idx_notes_student ON progress_notes(student_id);
CREATE INDEX idx_meetings_parent ON meetings(parent_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_audit_created ON audit_events(created_at);
