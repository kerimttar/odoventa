const express = require('express');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

// Çalışma kayıtlarını ve özet istatistikleri getir
router.get('/', async (req, res) => {
    try {
        const [sessionsRes, summaryRes] = await Promise.all([
            db.query(
                `SELECT st.*, c.course_name, c.course_code, c.color AS course_color
                 FROM study_sessions st
                 LEFT JOIN courses c ON st.course_id = c.id
                 WHERE st.user_id = $1
                 ORDER BY st.study_date DESC, st.created_at DESC
                 LIMIT 30`,
                [req.user.id]
            ),
            db.query(
                `SELECT 
                    COALESCE(SUM(duration_minutes) FILTER (WHERE study_date = CURRENT_DATE), 0)::int AS today_minutes,
                    COALESCE(SUM(duration_minutes) FILTER (WHERE study_date >= CURRENT_DATE - INTERVAL '6 days'), 0)::int AS week_minutes,
                    COALESCE(SUM(duration_minutes), 0)::int AS total_minutes
                 FROM study_sessions
                 WHERE user_id = $1`,
                [req.user.id]
            )
        ]);

        res.json({
            summary: summaryRes.rows[0],
            sessions: sessionsRes.rows
        });
    } catch (error) {
        console.error('Çalışma kayıtları hatası:', error);
        res.status(500).json({ error: 'Çalışma verileri alınırken hata oluştu.' });
    }
});

// Yeni çalışma oturumu kaydet
router.post('/', async (req, res) => {
    const { course_id, duration_minutes, study_date, notes } = req.body;

    if (!duration_minutes || Number(duration_minutes) <= 0) {
        return res.status(400).json({ error: 'Geçerli bir çalışma süresi (dakika) giriniz.' });
    }

    try {
        // Seçilen ders gerçekten bu kullanıcıya mı ait kontrol et
        if (course_id) {
            const courseCheck = await db.query(
                'SELECT id FROM courses WHERE id = $1 AND user_id = $2',
                [course_id, req.user.id]
            );
            if (courseCheck.rows.length === 0) {
                return res.status(403).json({ error: 'Geçersiz ders seçimi.' });
            }
        }

        const result = await db.query(
            `INSERT INTO study_sessions (user_id, course_id, duration_minutes, study_date, notes)
             VALUES ($1, $2, $3, COALESCE($4, CURRENT_DATE), $5)
             RETURNING *`,
            [
                req.user.id,
                course_id || null,
                Number(duration_minutes),
                study_date || null,
                notes ? notes.trim() : null
            ]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Çalışma kaydı ekleme hatası:', error);
        res.status(500).json({ error: 'Çalışma kaydı eklenirken hata oluştu.' });
    }
});

// Çalışma kaydı sil
router.delete('/:id', async (req, res) => {
    try {
        const result = await db.query(
            'DELETE FROM study_sessions WHERE id = $1 AND user_id = $2 RETURNING id',
            [req.params.id, req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Kayıt bulunamadı.' });
        }
        res.json({ message: 'Çalışma kaydı silindi.' });
    } catch (error) {
        console.error('Çalışma kaydı silme hatası:', error);
        res.status(500).json({ error: 'Silme sırasında hata oluştu.' });
    }
});

module.exports = router;