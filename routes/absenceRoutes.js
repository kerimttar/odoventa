const express = require('express');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

// Devamsızlıkları getir (isteğe bağlı course_id filtresiyle)
router.get('/', async (req, res) => {
    const { course_id } = req.query;

    try {
        let query = `
            SELECT ab.*, c.course_name, c.course_code, c.color AS course_color
            FROM absences ab
            JOIN courses c ON ab.course_id = c.id
            WHERE ab.user_id = $1
        `;
        const params = [req.user.id];

        if (course_id) {
            query += ' AND ab.course_id = $2';
            params.push(course_id);
        }

        query += ' ORDER BY ab.absence_date DESC, ab.created_at DESC';

        const result = await db.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Devamsızlık listeleme hatası:', error);
        res.status(500).json({ error: 'Devamsızlıklar yüklenirken hata oluştu.' });
    }
});

// Yeni devamsızlık ekle
router.post('/', async (req, res) => {
    const { course_id, absence_date, notes } = req.body;

    if (!course_id) {
        return res.status(400).json({ error: 'Ders seçimi zorunludur.' });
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
            `INSERT INTO absences (user_id, course_id, absence_date, notes)
             VALUES ($1, $2, COALESCE($3, CURRENT_DATE), $4)
             RETURNING *`,
            [
                req.user.id,
                course_id,
                absence_date || null,
                notes ? notes.trim() : null
            ]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Devamsızlık ekleme hatası:', error);
        res.status(500).json({ error: 'Devamsızlık eklenirken hata oluştu.' });
    }
});

// Devamsızlık sil
router.delete('/:id', async (req, res) => {
    try {
        const result = await db.query(
            'DELETE FROM absences WHERE id = $1 AND user_id = $2 RETURNING id',
            [req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Devamsızlık kaydı bulunamadı.' });
        }

        res.json({ message: 'Devamsızlık kaydı silindi.', id: Number(req.params.id) });
    } catch (error) {
        console.error('Devamsızlık silme hatası:', error);
        res.status(500).json({ error: 'Devamsızlık silinirken hata oluştu.' });
    }
});

module.exports = router;