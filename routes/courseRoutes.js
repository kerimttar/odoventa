const express = require('express');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

// Tüm dersleri getir (ödev sayılarıyla birlikte)
router.get('/', async (req, res) => {
    try {
        const result = await db.query(
            `SELECT c.*, 
                    COUNT(a.id)::int AS total_assignments,
                    COUNT(a.id) FILTER (WHERE a.is_completed = FALSE)::int AS pending_assignments
             FROM courses c
             LEFT JOIN assignments a ON c.id = a.course_id
             WHERE c.user_id = $1
             GROUP BY c.id
             ORDER BY c.created_at DESC`,
            [req.user.id]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Ders listeleme hatası:', error);
        res.status(500).json({ error: 'Dersler yüklenirken hata oluştu.' });
    }
});

// Yeni ders ekle
router.post('/', async (req, res) => {
    const { course_code, course_name, color } = req.body;

    if (!course_name || !course_name.trim()) {
        return res.status(400).json({ error: 'Ders adı zorunludur.' });
    }

    try {
        const result = await db.query(
            `INSERT INTO courses (user_id, course_code, course_name, color)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [
                req.user.id,
                course_code ? course_code.trim().toUpperCase() : null,
                course_name.trim(),
                color || '#3B82F6'
            ]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Ders ekleme hatası:', error);
        res.status(500).json({ error: 'Ders eklenirken hata oluştu.' });
    }
});

// Ders düzenle
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const { course_code, course_name, color } = req.body;

    if (!course_name || !course_name.trim()) {
        return res.status(400).json({ error: 'Ders adı zorunludur.' });
    }

    try {
        const result = await db.query(
            `UPDATE courses 
             SET course_code = $1, course_name = $2, color = $3
             WHERE id = $4 AND user_id = $5
             RETURNING *`,
            [
                course_code ? course_code.trim().toUpperCase() : null,
                course_name.trim(),
                color || '#3B82F6',
                id,
                req.user.id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Ders bulunamadı veya yetkiniz yok.' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Ders güncelleme hatası:', error);
        res.status(500).json({ error: 'Ders güncellenirken hata oluştu.' });
    }
});

// Ders sil
router.delete('/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const result = await db.query(
            'DELETE FROM courses WHERE id = $1 AND user_id = $2 RETURNING id',
            [id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Ders bulunamadı veya yetkiniz yok.' });
        }

        res.json({ message: 'Ders ve bağlı ödevler silindi.', id: Number(id) });
    } catch (error) {
        console.error('Ders silme hatası:', error);
        res.status(500).json({ error: 'Ders silinirken hata oluştu.' });
    }
});

module.exports = router;