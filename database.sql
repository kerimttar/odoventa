-- 1. Kullanıcılar Tablosu
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    education_level VARCHAR(50) DEFAULT 'university', -- ilkokul, ortaokul, lise, universite
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Dersler Tablosu
CREATE TABLE courses (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_code VARCHAR(20), -- Opsiyonel (İlkokul/Lise için boş bırakılabilir)
    course_name VARCHAR(100) NOT NULL,
    color VARCHAR(7) DEFAULT '#3B82F6', -- Hex renk kodu
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Ödevler Tablosu
CREATE TABLE assignments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    due_date TIMESTAMP NOT NULL,
    priority VARCHAR(10) CHECK (priority IN ('low', 'medium', 'high')) DEFAULT 'medium',
    is_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Sınavlar Tablosu (2. Aşama için hazır)
CREATE TABLE exams (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    exam_type VARCHAR(50) NOT NULL, -- Vize, Final, Quiz, Deneme
    exam_date TIMESTAMP NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Notlar Tablosu (2. Aşama için hazır)
CREATE TABLE grades (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(100) NOT NULL, -- Vize 1, Proje, Sözlü vb.
    score NUMERIC(5,2) NOT NULL,
    weight NUMERIC(5,2) DEFAULT 100, -- Ortalamaya etki yüzdesi
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Sorgu performansı için indeksler
CREATE INDEX idx_courses_user ON courses(user_id);
CREATE INDEX idx_assignments_user ON assignments(user_id);
CREATE INDEX idx_assignments_due_date ON assignments(due_date);

-- 6. Haftalık Ders Programı Tablosu
CREATE TABLE schedules (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 1 AND 7), -- 1: Pazartesi ... 7: Pazar
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    classroom VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Günlük Çalışma Süresi Takibi Tablosu
CREATE TABLE study_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    study_date DATE DEFAULT CURRENT_DATE,
    notes VARCHAR(200),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE users
ADD COLUMN IF NOT EXISTS reset_token VARCHAR(255),
ADD COLUMN IF NOT EXISTS reset_token_expires TIMESTAMP;

CREATE INDEX idx_schedules_user ON schedules(user_id);
CREATE INDEX idx_study_sessions_user ON study_sessions(user_id);