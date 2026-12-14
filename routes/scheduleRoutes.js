const express = require('express');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

// Haftalık ders programını getir
router.get('/', async (req, res) => {
    try {
        const result = await db.query(
            `SELECT s.*, c.course_name, c.course_code, c.color AS course_color
             FROM schedules s
             JOIN courses c ON s.course_id = c.id
             WHERE s.user_id = $1
             ORDER BY s.day_of_week ASC, s.start_time ASC`,
            [req.user.id]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Ders programı hatası:', error);
        res.status(500).json({ error: 'Ders programı yüklenirken hata oluştu.' });
    }
});

// Ders programına saat ekle
router.post('/', async (req, res) => {
    const { course_id, day_of_week, start_time, end_time, classroom } = req.body;

    if (!course_id || !day_of_week || !start_time || !end_time) {
        return res.status(400).json({ error: 'Ders, gün, başlangıç ve bitiş saati zorunludur.' });
    }

    if (end_time <= start_time) {
        return res.status(400).json({ error: 'Bitiş saati başlangıç saatinden sonra olmalıdır.' });
    }

    try {
        const courseCheck = await db.query(
            'SELECT id FROM courses WHERE id = $1 AND user_id = $2',
            [course_id, req.user.id]
        );
        if (courseCheck.rows.length === 0) {
            return res.status(403).json({ error: 'Geçersiz ders seçimi.' });
        }

        const conflictCheck = await db.query(
            `SELECT s.start_time, s.end_time, c.course_name
             FROM schedules s
             JOIN courses c ON s.course_id = c.id
             WHERE s.user_id = $1 AND s.day_of_week = $2
               AND s.start_time < $4::time AND s.end_time > $3::time`,
            [req.user.id, Number(day_of_week), start_time, end_time]
        );
        if (conflictCheck.rows.length > 0) {
            const c = conflictCheck.rows[0];
            return res.status(400).json({
                error: `Saat çakışması: Bu aralıkta "${c.course_name}" (${c.start_time.slice(0, 5)} - ${c.end_time.slice(0, 5)}) dersi bulunuyor.`
            });
        }

        const result = await db.query(
            `INSERT INTO schedules (user_id, course_id, day_of_week, start_time, end_time, classroom)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [
                req.user.id,
                course_id,
                Number(day_of_week),
                start_time,
                end_time,
                classroom ? classroom.trim() : null
            ]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Ders programı ekleme hatası:', error);
        res.status(500).json({ error: 'Ders saati eklenirken hata oluştu.' });
    }
});

// Ders saati güncelle
router.put('/:id', async (req, res) => {
    const { course_id, day_of_week, start_time, end_time, classroom } = req.body;

    if (!course_id || !day_of_week || !start_time || !end_time) {
        return res.status(400).json({ error: 'Ders, gün, başlangıç ve bitiş saati zorunludur.' });
    }

    if (end_time <= start_time) {
        return res.status(400).json({ error: 'Bitiş saati başlangıç saatinden sonra olmalıdır.' });
    }

    try {
        const courseCheck = await db.query(
            'SELECT id FROM courses WHERE id = $1 AND user_id = $2',
            [course_id, req.user.id]
        );
        if (courseCheck.rows.length === 0) {
            return res.status(403).json({ error: 'Geçersiz ders seçimi.' });
        }

        const conflictCheck = await db.query(
            `SELECT s.start_time, s.end_time, c.course_name
             FROM schedules s
             JOIN courses c ON s.course_id = c.id
             WHERE s.user_id = $1 AND s.day_of_week = $2 AND s.id <> $5
               AND s.start_time < $4::time AND s.end_time > $3::time`,
            [req.user.id, Number(day_of_week), start_time, end_time, req.params.id]
        );
        if (conflictCheck.rows.length > 0) {
            const c = conflictCheck.rows[0];
            return res.status(400).json({
                error: `Saat çakışması: Bu aralıkta "${c.course_name}" (${c.start_time.slice(0, 5)} - ${c.end_time.slice(0, 5)}) dersi bulunuyor.`
            });
        }

        const result = await db.query(
            `UPDATE schedules
             SET course_id = $1, day_of_week = $2, start_time = $3, end_time = $4, classroom = $5
             WHERE id = $6 AND user_id = $7
             RETURNING *`,
            [
                course_id,
                Number(day_of_week),
                start_time,
                end_time,
                classroom ? classroom.trim() : null,
                req.params.id,
                req.user.id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Kayıt bulunamadı.' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Ders programı güncelleme hatası:', error);
        res.status(500).json({ error: 'Ders saati güncellenirken hata oluştu.' });
    }
});

// Ders saati sil
router.delete('/:id', async (req, res) => {
    try {
        const result = await db.query(
            'DELETE FROM schedules WHERE id = $1 AND user_id = $2 RETURNING id',
            [req.params.id, req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Kayıt bulunamadı.' });
        }
        res.json({ message: 'Ders saati silindi.' });
    } catch (error) {
        console.error('Ders programı silme hatası:', error);
        res.status(500).json({ error: 'Silme sırasında hata oluştu.' });
    }
});

module.exports = router;