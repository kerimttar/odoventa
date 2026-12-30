-- =====================================================================
-- Odoventa Veritabanı Şeması (PostgreSQL - Neon Güncel Tam Şema + Demo)
-- =====================================================================

-- 1. Kullanıcılar Tablosu
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(180) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    education_level VARCHAR(50) DEFAULT 'universite',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reset_token VARCHAR(255),
    reset_token_expires TIMESTAMP,
    is_university BOOLEAN DEFAULT FALSE,
    is_verified BOOLEAN DEFAULT TRUE,
    verification_code VARCHAR(10),
    verification_expires TIMESTAMP,
    avatar_url TEXT,
    avatar_color VARCHAR(20) DEFAULT '#6366f1',
    school_name VARCHAR(150),
    department VARCHAR(150),
    active_term VARCHAR(50) DEFAULT '2026-2027 Güz',
    target_gpa NUMERIC(5, 2),
    pomo_focus INT DEFAULT 25,
    pomo_short INT DEFAULT 5,
    pomo_long INT DEFAULT 15,
    pomo_sound BOOLEAN DEFAULT TRUE
);

-- 2. Dersler Tablosu
CREATE TABLE IF NOT EXISTS courses (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_code VARCHAR(30),
    course_name VARCHAR(150) NOT NULL,
    color VARCHAR(20) DEFAULT '#6366f1',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    max_absences INT DEFAULT NULL,
    instructor VARCHAR(150),
    ects NUMERIC(4, 1)
);

-- 3. Ödevler Tablosu
CREATE TABLE IF NOT EXISTS assignments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    due_date TIMESTAMPTZ NOT NULL,
    priority VARCHAR(20) DEFAULT 'medium',
    is_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    start_date TIMESTAMP,
    status VARCHAR(20) DEFAULT 'pending'
);

-- 4. Sınavlar Tablosu
CREATE TABLE IF NOT EXISTS exams (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    exam_type VARCHAR(60) NOT NULL,
    exam_date TIMESTAMPTZ NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    score NUMERIC(5, 2)
);

-- 5. Not Takibi Tablosu
CREATE TABLE IF NOT EXISTS grades (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(120) NOT NULL,
    score NUMERIC(5, 2) NOT NULL CHECK (score >= 0 AND score <= 100),
    weight NUMERIC(5, 2) NOT NULL DEFAULT 100 CHECK (weight > 0 AND weight <= 100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    term VARCHAR(40) DEFAULT '2026-2027 Güz'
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

-- 8. Devamsızlık Tablosu
CREATE TABLE IF NOT EXISTS absences (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    absence_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 9. Akademik Etkinlikler Tablosu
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

-- 10. Hedef Sistemi Tablosu (Günlük / Haftalık / Aylık)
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

-- =====================================================================
-- Performans İndeksleri
-- =====================================================================
CREATE INDEX IF NOT EXISTS idx_courses_user ON courses(user_id);
CREATE INDEX IF NOT EXISTS idx_assignments_user_due ON assignments(user_id, due_date);
CREATE INDEX IF NOT EXISTS idx_exams_user_date ON exams(user_id, exam_date);
CREATE INDEX IF NOT EXISTS idx_grades_user_course ON grades(user_id, course_id);
CREATE INDEX IF NOT EXISTS idx_schedules_user_day ON schedules(user_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_study_sessions_user_date ON study_sessions(user_id, study_date);

-- =====================================================================
-- Demo Kullanıcı ve Örnek Veriler (Seed)
-- =====================================================================

-- 1. Demo Kullanıcıyı Oluştur (Varsa tekrar oluşturmaz)
INSERT INTO users (
    full_name, email, password_hash, education_level,
    school_name, department, active_term, target_gpa,
    pomo_focus, pomo_short, pomo_long, pomo_sound,
    avatar_color, is_verified, is_university
)
VALUES (
    'Demo Öğrenci',
    'demo@odoventa.me',
    '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
    'universite',
    'Örnek Üniversitesi',
    'Bilgisayar Programcılığı',
    '2026-2027 Güz',
    3.50,
    25, 5, 15, TRUE,
    '#6366f1', TRUE, TRUE
)
ON CONFLICT (email) DO NOTHING;

-- 2. Demo Kullanıcının ID'sini alıp örnek verileri yükle
DO $$
DECLARE
    demo_id INT;
    c_veritabani INT;
    c_web INT;
    c_algoritma INT;
    c_mat INT;
BEGIN
    SELECT id INTO demo_id FROM users WHERE email = 'demo@odoventa.me';

    -- Eğer zaten ders varsa tekrar ekleme (idempotent)
    IF NOT EXISTS (SELECT 1 FROM courses WHERE user_id = demo_id) THEN
        -- Dersler
        INSERT INTO courses (user_id, course_code, course_name, color, max_absences, instructor, ects)
        VALUES (demo_id, 'BİL201', 'Veritabanı Yönetim Sistemleri', '#6366f1', 4, 'Dr. Ahmet Yılmaz', 5.0)
        RETURNING id INTO c_veritabani;

        INSERT INTO courses (user_id, course_code, course_name, color, max_absences, instructor, ects)
        VALUES (demo_id, 'BİL205', 'Web Programlama', '#10b981', 4, 'Öğr. Gör. Zeynep Kaya', 6.0)
        RETURNING id INTO c_web;

        INSERT INTO courses (user_id, course_code, course_name, color, max_absences, instructor, ects)
        VALUES (demo_id, 'BİL203', 'Veri Yapıları ve Algoritmalar', '#f59e0b', 5, 'Doç. Dr. Mehmet Demir', 5.0)
        RETURNING id INTO c_algoritma;

        INSERT INTO courses (user_id, course_code, course_name, color, max_absences, instructor, ects)
        VALUES (demo_id, 'MAT102', 'Ayrık Matematik', '#ec4899', 4, 'Prof. Dr. Selin Arslan', 4.0)
        RETURNING id INTO c_mat;

        -- Ödevler
        INSERT INTO assignments (user_id, course_id, title, description, due_date, priority, status, is_completed) VALUES
        (demo_id, c_veritabani, 'ER Diyagramı ve Normalizasyon Raporu', '3NF seviyesine kadar normalizasyon adımlarını PDF olarak yükle.', NOW() + INTERVAL '2 days', 'high', 'in_progress', FALSE),
        (demo_id, c_web, 'REST API Endpoint Tasarımı', 'Express.js ile CRUD işlemlerini tamamla.', NOW() + INTERVAL '5 days', 'medium', 'pending', FALSE),
        (demo_id, c_algoritma, 'İkili Arama Ağacı (BST) Uygulaması', 'Ekleme, silme ve arama fonksiyonlarını yaz.', NOW() + INTERVAL '1 day', 'high', 'pending', FALSE),
        (demo_id, c_mat, 'Graf Teorisi Problem Seti', 'Sayfa 42-45 arası alıştırmalar.', NOW() - INTERVAL '2 days', 'low', 'completed', TRUE);

        -- Sınavlar
        INSERT INTO exams (user_id, course_id, exam_type, exam_date, notes, score) VALUES
        (demo_id, c_veritabani, 'Vize', NOW() - INTERVAL '14 days', 'SQL sorguları ve ilişkisel cebir', 85),
        (demo_id, c_web, 'Final', NOW() + INTERVAL '12 days', 'HTML/CSS/JS ve Node.js konuları', NULL),
        (demo_id, c_algoritma, 'Quiz', NOW() + INTERVAL '4 days', 'Big-O notasyonu ve sıralama algoritmaları', NULL),
        (demo_id, c_mat, 'Vize', NOW() - INTERVAL '10 days', 'Mantık ve kümeler', 78);

        -- Notlar
        INSERT INTO grades (user_id, course_id, title, score, weight, term) VALUES
        (demo_id, c_veritabani, 'Vize', 85, 40, '2026-2027 Güz'),
        (demo_id, c_web, 'Proje 1', 92, 30, '2026-2027 Güz'),
        (demo_id, c_algoritma, 'Quiz 1', 88, 20, '2026-2027 Güz'),
        (demo_id, c_mat, 'Vize', 78, 40, '2026-2027 Güz');

        -- Haftalık Ders Programı
        INSERT INTO schedules (user_id, course_id, day_of_week, start_time, end_time, classroom) VALUES
        (demo_id, c_veritabani, 1, '09:30', '12:00', 'B-204'),
        (demo_id, c_web, 2, '13:00', '16:00', 'Bilgisayar Lab 2'),
        (demo_id, c_algoritma, 3, '10:00', '12:30', 'A-108'),
        (demo_id, c_mat, 4, '14:00', '16:00', 'C-301');

        -- Çalışma Süresi (Pomodoro)
        INSERT INTO study_sessions (user_id, course_id, duration_minutes, study_date, notes) VALUES
        (demo_id, c_veritabani, 50, CURRENT_DATE, 'JOIN sorguları tekrarı'),
        (demo_id, c_web, 75, CURRENT_DATE - 1, 'REST API geliştirme'),
        (demo_id, c_algoritma, 45, CURRENT_DATE - 2, 'BST kodlama'),
        (demo_id, c_mat, 30, CURRENT_DATE - 3, 'Soru çözümü');

        -- Devamsızlık
        INSERT INTO absences (user_id, course_id, absence_date, notes) VALUES
        (demo_id, c_veritabani, CURRENT_DATE - 7, 'Sağlık raporu'),
        (demo_id, c_mat, CURRENT_DATE - 12, 'Ulaşım gecikmesi');

        -- Akademik Etkinlikler
        INSERT INTO academic_events (user_id, title, event_date, category, color, notes) VALUES
        (demo_id, 'Dönem Projesi Sunumu', CURRENT_DATE + 9, 'Sunum', '#8b5cf6', '10 dakikalık canlı demo'),
        (demo_id, 'Final Haftası Başlangıcı', CURRENT_DATE + 15, 'Sınav', '#ef4444', 'Tüm sınav takvimini kontrol et');

        -- Hedefler
        INSERT INTO goals (user_id, title, goal_type, metric_type, target_value, current_value, is_completed) VALUES
        (demo_id, 'Bugün 2 Pomodoro tamamla', 'daily', 'minutes', 50, 50, TRUE),
        (demo_id, 'Bu hafta 3 ödev bitir', 'weekly', 'tasks', 3, 1, FALSE),
        (demo_id, 'Aylık 1200 dk çalışma', 'monthly', 'minutes', 1200, 200, FALSE);
    END IF;
END $$;



-- 1. Ders Konu / Müfredat Takibi (Checklist)
CREATE TABLE IF NOT EXISTS course_topics (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    week_no INTEGER DEFAULT 1,
    title VARCHAR(200) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending | studied | reviewed | done
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_course_topics_course ON course_topics(course_id, week_no);

-- 2. Ödev Alt Görevleri (Subtasks)
CREATE TABLE IF NOT EXISTS assignment_subtasks (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    is_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_subtasks_assignment ON assignment_subtasks(assignment_id);

-- 3. Hızlı Ders Notları & Kaynak Linkleri
CREATE TABLE IF NOT EXISTS course_resources (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    resource_type VARCHAR(20) NOT NULL DEFAULT 'note', -- note | link
    title VARCHAR(180) NOT NULL,
    content TEXT NOT NULL, -- note ise kısa not, link ise URL
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_course_resources_course ON course_resources(course_id);



