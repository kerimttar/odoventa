const express = require('express');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

router.get('/:assignmentId', async (req, res) => {
    try {
        const result = await db.query(
            `SELECT * FROM assignment_subtasks
             WHERE assignment_id = $1 AND user_id = $2
             ORDER BY id ASC`,
            [req.params.assignmentId, req.user.id]
        );
        res.json(result.rows);
    } catch (err) {
        console.error('Alt görev listeleme hatası:', err);
        res.status(500).json({ error: 'Alt görevler yüklenirken hata oluştu.' });
    }
});

router.post('/:assignmentId', async (req, res) => {
    const { title } = req.body;
    if (!title || !title.trim()) {
        return res.status(400).json({ error: 'Alt görev başlığı zorunludur.' });
    }
    try {
        const check = await db.query(
            'SELECT id FROM assignments WHERE id = $1 AND user_id = $2',
            [req.params.assignmentId, req.user.id]
        );
        if (check.rows.length === 0) return res.status(403).json({ error: 'Geçersiz ödev.' });

        const result = await db.query(
            `INSERT INTO assignment_subtasks (user_id, assignment_id, title)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [req.user.id, req.params.assignmentId, title.trim()]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('Alt görev ekleme hatası:', err);
        res.status(500).json({ error: 'Alt görev eklenirken hata oluştu.' });
    }
});

router.patch('/:subtaskId/toggle', async (req, res) => {
    try {
        const result = await db.query(
            `UPDATE assignment_subtasks
             SET is_completed = NOT is_completed
             WHERE id = $1 AND user_id = $2
             RETURNING *`,
            [req.params.subtaskId, req.user.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Alt görev bulunamadı.' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Alt görev güncelleme hatası:', err);
        res.status(500).json({ error: 'Alt görev güncellenirken hata oluştu.' });
    }
});

router.delete('/:subtaskId', async (req, res) => {
    try {
        const result = await db.query(
            `DELETE FROM assignment_subtasks WHERE id = $1 AND user_id = $2 RETURNING id`,
            [req.params.subtaskId, req.user.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Alt görev bulunamadı.' });
        res.json({ message: 'Alt görev silindi.' });
    } catch (err) {
        console.error('Alt görev silme hatası:', err);
        res.status(500).json({ error: 'Alt görev silinirken hata oluştu.' });
    }
});

module.exports = router;