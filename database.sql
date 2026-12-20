-- Odoventa Veritabanı Şeması (PostgreSQL)

-- 1. Kullanıcılar Tablosu
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(180) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    education_level VARCHAR(50) DEFAULT 'universite',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Dersler Tablosu
CREATE TABLE IF NOT EXISTS courses (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_code VARCHAR(30),
    course_name VARCHAR(150) NOT NULL,
    color VARCHAR(20) DEFAULT '#6366f1',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Ödevler Tablosu
CREATE TABLE IF NOT EXISTS assignments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    due_date TIMESTAMP NOT NULL,
    priority VARCHAR(20) DEFAULT 'medium',
    is_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Sınavlar Tablosu
CREATE TABLE IF NOT EXISTS exams (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    exam_type VARCHAR(60) NOT NULL,
    exam_date TIMESTAMP NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Not Takibi Tablosu
CREATE TABLE IF NOT EXISTS grades (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(120) NOT NULL,
    score NUMERIC(5, 2) NOT NULL CHECK (score >= 0 AND score <= 100),
    weight NUMERIC(5, 2) NOT NULL DEFAULT 100 CHECK (weight > 0 AND weight <= 100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Haftalık Ders Programı Tablosu
CREATE TABLE IF NOT EXISTS schedules (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    classroom VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Çalışma Süresi & Pomodoro Takibi Tablosu
CREATE TABLE IF NOT EXISTS study_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    study_date DATE DEFAULT CURRENT_DATE,
    notes VARCHAR(200),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Performans İndeksleri
CREATE INDEX IF NOT EXISTS idx_courses_user ON courses(user_id);
CREATE INDEX IF NOT EXISTS idx_assignments_user_due ON assignments(user_id, due_date);
CREATE INDEX IF NOT EXISTS idx_exams_user_date ON exams(user_id, exam_date);
CREATE INDEX IF NOT EXISTS idx_grades_user_course ON grades(user_id, course_id);
CREATE INDEX IF NOT EXISTS idx_schedules_user_day ON schedules(user_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_study_sessions_user_date ON study_sessions(user_id, study_date);



ALTER TABLE users
ADD COLUMN IF NOT EXISTS reset_token VARCHAR(255),
ADD COLUMN IF NOT EXISTS reset_token_expires TIMESTAMP;

-- 1. Dersler tablosuna devamsızlık sınırı (NULL = Sınır belirtilmedi)
ALTER TABLE courses
ADD COLUMN max_absences INT DEFAULT NULL;

-- 2. Hangi tarihte gitmediğini tutan ayrı tablo
CREATE TABLE IF NOT EXISTS absences (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    absence_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

ALTER TABLE assignments ALTER COLUMN due_date TYPE TIMESTAMPTZ USING due_date AT TIME ZONE 'Europe/Istanbul';
ALTER TABLE exams ALTER COLUMN exam_date TYPE TIMESTAMPTZ USING exam_date AT TIME ZONE 'Europe/Istanbul';

ALTER TABLE users
ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS verification_code VARCHAR(10),
ADD COLUMN IF NOT EXISTS verification_expires TIMESTAMP;

-- 1. Dersler tablosuna öğretim görevlisi ve kredi/AKTS
ALTER TABLE courses
    ADD COLUMN IF NOT EXISTS instructor VARCHAR(150),
    ADD COLUMN IF NOT EXISTS ects NUMERIC(4,1);

-- 2. Ödevler tablosuna başlangıç tarihi ve 3'lü durum (pending, in_progress, completed)
ALTER TABLE assignments
    ADD COLUMN IF NOT EXISTS start_date TIMESTAMP,
    ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'pending';

-- Mevcut ödevlerin status değerini is_completed'a göre eşitle
UPDATE assignments
SET status = CASE WHEN is_completed = true THEN 'completed' ELSE 'pending' END
WHERE status IS NULL OR (is_completed = true AND status != 'completed');

-- 3. Sınavlar tablosuna sınav sonrası alınan not
ALTER TABLE exams
    ADD COLUMN IF NOT EXISTS score NUMERIC(5,2);

-- 4. Akademik takvim için önemli etkinlikler tablosu (tatil, kayıt, sunum vb.)
CREATE TABLE IF NOT EXISTS academic_events (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    event_date DATE NOT NULL,
    category VARCHAR(50) DEFAULT 'Etkinlik',
    color VARCHAR(20) DEFAULT '#8b5cf6',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- 1. Hedef Sistemi Tablosu (Günlük / Haftalık / Aylık)
CREATE TABLE IF NOT EXISTS goals (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(180) NOT NULL,
    goal_type VARCHAR(20) NOT NULL CHECK (goal_type IN ('daily', 'weekly', 'monthly')),
    metric_type VARCHAR(20) NOT NULL DEFAULT 'minutes' CHECK (metric_type IN ('minutes', 'tasks', 'custom')),
    target_value NUMERIC(10, 2) NOT NULL DEFAULT 1,
    current_value NUMERIC(10, 2) NOT NULL DEFAULT 0,
    period_date DATE NOT NULL DEFAULT CURRENT_DATE,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Dönemsel Not Karşılaştırması için grades tablosuna term kolonu (opsiyonel)
ALTER TABLE grades
ADD COLUMN IF NOT EXISTS term VARCHAR(40) DEFAULT '2026-2027 Güz';


ALTER TABLE users
ADD COLUMN IF NOT EXISTS avatar_url TEXT,
ADD COLUMN IF NOT EXISTS avatar_color VARCHAR(20) DEFAULT '#6366f1',
ADD COLUMN IF NOT EXISTS school_name VARCHAR(150),
ADD COLUMN IF NOT EXISTS department VARCHAR(150),
ADD COLUMN IF NOT EXISTS active_term VARCHAR(50) DEFAULT '2026-2027 Güz',
ADD COLUMN IF NOT EXISTS target_gpa NUMERIC(5,2),
ADD COLUMN IF NOT EXISTS pomo_focus INT DEFAULT 25,
ADD COLUMN IF NOT EXISTS pomo_short INT DEFAULT 5,
ADD COLUMN IF NOT EXISTS pomo_long INT DEFAULT 15,
ADD COLUMN IF NOT EXISTS pomo_sound BOOLEAN DEFAULT TRUE;