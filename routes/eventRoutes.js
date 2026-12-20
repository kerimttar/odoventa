const express = require('express');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

// Akademik etkinlikleri getir
router.get('/', async (req, res) => {
    try {
        const result = await db.query(
            `SELECT * FROM academic_events
             WHERE user_id = $1
             ORDER BY event_date ASC, created_at DESC`,
            [req.user.id]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Etkinlik listeleme hatası:', error);
        res.status(500).json({ error: 'Etkinlikler yüklenirken hata oluştu.' });
    }
});

// Yeni akademik etkinlik ekle
router.post('/', async (req, res) => {
    const { title, event_date, category, color, notes } = req.body;

    if (!title || !title.trim() || !event_date) {
        return res.status(400).json({ error: 'Etkinlik başlığı ve tarihi zorunludur.' });
    }

    try {
        const result = await db.query(
            `INSERT INTO academic_events (user_id, title, event_date, category, color, notes)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [
                req.user.id,
                title.trim(),
                event_date,
                category && category.trim() ? category.trim() : 'Etkinlik',
                color || '#8b5cf6',
                notes && notes.trim() ? notes.trim() : null
            ]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Etkinlik ekleme hatası:', error);
        res.status(500).json({ error: 'Etkinlik eklenirken hata oluştu.' });
    }
});

// Etkinlik sil
router.delete('/:id', async (req, res) => {
    try {
        const result = await db.query(
            'DELETE FROM academic_events WHERE id = $1 AND user_id = $2 RETURNING id',
            [req.params.id, req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Etkinlik bulunamadı.' });
        }
        res.json({ message: 'Etkinlik silindi.', id: Number(req.params.id) });
    } catch (error) {
        console.error('Etkinlik silme hatası:', error);
        res.status(500).json({ error: 'Etkinlik silinirken hata oluştu.' });
    }
});

module.exports = router;