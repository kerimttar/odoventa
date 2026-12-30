const express = require('express');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

// Dersin sahipliğini kontrol eden yardımcı
async function verifyCourseOwner(courseId, userId) {
    const res = await db.query('SELECT id FROM courses WHERE id = $1 AND user_id = $2', [courseId, userId]);
    return res.rows.length > 0;
}

// --- KONULAR (TOPICS) ---
router.get('/:courseId/topics', async (req, res) => {
    try {
        if (!(await verifyCourseOwner(req.params.courseId, req.user.id))) {
            return res.status(403).json({ error: 'Geçersiz ders.' });
        }
        const result = await db.query(
            `SELECT * FROM course_topics
             WHERE course_id = $1 AND user_id = $2
             ORDER BY week_no ASC, id ASC`,
            [req.params.courseId, req.user.id]
        );
        res.json(result.rows);
    } catch (err) {
        console.error('Konu listeleme hatası:', err);
        res.status(500).json({ error: 'Konular yüklenirken hata oluştu.' });
    }
});

router.post('/:courseId/topics', async (req, res) => {
    const { week_no, title } = req.body;
    if (!title || !title.trim()) {
        return res.status(400).json({ error: 'Konu başlığı zorunludur.' });
    }
    try {
        if (!(await verifyCourseOwner(req.params.courseId, req.user.id))) {
            return res.status(403).json({ error: 'Geçersiz ders.' });
        }
        const result = await db.query(
            `INSERT INTO course_topics (user_id, course_id, week_no, title, status)
             VALUES ($1, $2, $3, $4, 'pending')
             RETURNING *`,
            [req.user.id, req.params.courseId, Number(week_no) || 1, title.trim()]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('Konu ekleme hatası:', err);
        res.status(500).json({ error: 'Konu eklenirken hata oluştu.' });
    }
});

router.patch('/topics/:topicId/status', async (req, res) => {
    const allowed = ['pending', 'studied', 'reviewed', 'done'];
    const { status } = req.body;
    if (!allowed.includes(status)) {
        return res.status(400).json({ error: 'Geçersiz durum.' });
    }
    try {
        const result = await db.query(
            `UPDATE course_topics SET status = $1 WHERE id = $2 AND user_id = $3 RETURNING *`,
            [status, req.params.topicId, req.user.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Konu bulunamadı.' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Konu güncelleme hatası:', err);
        res.status(500).json({ error: 'Konu güncellenirken hata oluştu.' });
    }
});

router.delete('/topics/:topicId', async (req, res) => {
    try {
        const result = await db.query(
            `DELETE FROM course_topics WHERE id = $1 AND user_id = $2 RETURNING id`,
            [req.params.topicId, req.user.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Konu bulunamadı.' });
        res.json({ message: 'Konu silindi.' });
    } catch (err) {
        console.error('Konu silme hatası:', err);
        res.status(500).json({ error: 'Konu silinirken hata oluştu.' });
    }
});

// --- KAYNAKLAR & HIZLI NOTLAR (RESOURCES) ---
router.get('/:courseId/resources', async (req, res) => {
    try {
        if (!(await verifyCourseOwner(req.params.courseId, req.user.id))) {
            return res.status(403).json({ error: 'Geçersiz ders.' });
        }
        const result = await db.query(
            `SELECT * FROM course_resources
             WHERE course_id = $1 AND user_id = $2
             ORDER BY created_at DESC`,
            [req.params.courseId, req.user.id]
        );
        res.json(result.rows);
    } catch (err) {
        console.error('Kaynak listeleme hatası:', err);
        res.status(500).json({ error: 'Kaynaklar yüklenirken hata oluştu.' });
    }
});

router.post('/:courseId/resources', async (req, res) => {
    const { resource_type, title, content } = req.body;
    if (!title || !title.trim() || !content || !content.trim()) {
        return res.status(400).json({ error: 'Başlık ve içerik/link zorunludur.' });
    }
    const type = resource_type === 'link' ? 'link' : 'note';
    try {
        if (!(await verifyCourseOwner(req.params.courseId, req.user.id))) {
            return res.status(403).json({ error: 'Geçersiz ders.' });
        }
        const result = await db.query(
            `INSERT INTO course_resources (user_id, course_id, resource_type, title, content)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [req.user.id, req.params.courseId, type, title.trim(), content.trim()]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('Kaynak ekleme hatası:', err);
        res.status(500).json({ error: 'Kaynak eklenirken hata oluştu.' });
    }
});

router.delete('/resources/:resourceId', async (req, res) => {
    try {
        const result = await db.query(
            `DELETE FROM course_resources WHERE id = $1 AND user_id = $2 RETURNING id`,
            [req.params.resourceId, req.user.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Kaynak bulunamadı.' });
        res.json({ message: 'Kaynak silindi.' });
    } catch (err) {
        console.error('Kaynak silme hatası:', err);
        res.status(500).json({ error: 'Kaynak silinirken hata oluştu.' });
    }
});

module.exports = router;    