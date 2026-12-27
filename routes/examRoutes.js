const express = require('express');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

// Tüm sınavları getir
router.get('/', async (req, res) => {
    try {
        const result = await db.query(
            `SELECT e.*, c.course_name, c.course_code, c.color AS course_color
             FROM exams e
             JOIN courses c ON e.course_id = c.id
             WHERE e.user_id = $1
             ORDER BY e.exam_date ASC`,
            [req.user.id]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Sınav listeleme hatası:', error);
        res.status(500).json({ error: 'Sınavlar yüklenirken hata oluştu.' });
    }
});

// Yeni sınav ekle
router.post('/', async (req, res) => {
    const { course_id, exam_type, exam_date, notes } = req.body;

    if (!course_id || !exam_type || !exam_date) {
        return res.status(400).json({ error: 'Ders, sınav türü ve tarih zorunludur.' });
    }

    try {
        const courseCheck = await db.query(
            'SELECT id FROM courses WHERE id = $1 AND user_id = $2',
            [course_id, req.user.id]
        );
        if (courseCheck.rows.length === 0) {
            return res.status(403).json({ error: 'Geçersiz ders seçimi.' });
        }

        const result = await db.query(
            `INSERT INTO exams (user_id, course_id, exam_type, exam_date, notes)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [req.user.id, course_id, exam_type.trim(), exam_date, notes ? notes.trim() : null]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Sınav ekleme hatası:', error);
        res.status(500).json({ error: 'Sınav eklenirken hata oluştu.' });
    }
});

// Sınav güncelle
router.put('/:id', async (req, res) => {
    const { course_id, exam_type, exam_date, notes } = req.body;

    if (!course_id || !exam_type || !exam_date) {
        return res.status(400).json({ error: 'Ders, sınav türü ve tarih zorunludur.' });
    }

    try {
        const courseCheck = await db.query(
            'SELECT id FROM courses WHERE id = $1 AND user_id = $2',
            [course_id, req.user.id]
        );
        if (courseCheck.rows.length === 0) {
            return res.status(403).json({ error: 'Geçersiz ders seçimi.' });
        }

        const result = await db.query(
            `UPDATE exams
             SET course_id = $1, exam_type = $2, exam_date = $3, notes = $4
             WHERE id = $5 AND user_id = $6
             RETURNING *`,
            [
                course_id,
                exam_type.trim(),
                exam_date,
                notes ? notes.trim() : null,
                req.params.id,
                req.user.id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Sınav bulunamadı.' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Sınav güncelleme hatası:', error);
        res.status(500).json({ error: 'Sınav güncellenirken hata oluştu.' });
    }
});

// Sınav sil
router.delete('/:id', async (req, res) => {
    try {
        const result = await db.query(
            'DELETE FROM exams WHERE id = $1 AND user_id = $2 RETURNING id',
            [req.params.id, req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Sınav bulunamadı.' });
        }
        res.json({ message: 'Sınav silindi.' });
    } catch (error) {
        console.error('Sınav silme hatası:', error);
        res.status(500).json({ error: 'Sınav silinirken hata oluştu.' });
    }
});

module.exports = router;