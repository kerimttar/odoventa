const express = require('express');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

// Tüm notları getir (ders kredisi/AKTS dahil)
router.get('/', async (req, res) => {
    try {
        const result = await db.query(
            `SELECT g.*, c.course_name, c.course_code, c.color AS course_color, c.ects
             FROM grades g
             JOIN courses c ON g.course_id = c.id
             WHERE g.user_id = $1
             ORDER BY c.course_name ASC, g.created_at ASC`,
            [req.user.id]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Not listeleme hatası:', error);
        res.status(500).json({ error: 'Notlar yüklenirken hata oluştu.' });
    }
});

// Yeni not ekle
router.post('/', async (req, res) => {
    const { course_id, title, score, weight } = req.body;

    if (!course_id || !title || score === undefined || score === '') {
        return res.status(400).json({ error: 'Ders, sınav/ödev adı ve puan zorunludur.' });
    }

    const numericScore = Number(score);
    if (isNaN(numericScore) || numericScore < 0 || numericScore > 100) {
        return res.status(400).json({ error: 'Puan 0 ile 100 arasında olmalıdır.' });
    }

    const numericWeight = weight !== undefined && weight !== '' ? Number(weight) : 100;
    if (isNaN(numericWeight) || numericWeight <= 0 || numericWeight > 100) {
        return res.status(400).json({ error: 'Etki yüzdesi 1 ile 100 arasında olmalıdır.' });
    }

    try {
        const courseCheck = await db.query(
            'SELECT id FROM courses WHERE id = $1 AND user_id = $2',
            [course_id, req.user.id]
        );
        if (courseCheck.rows.length === 0) {
            return res.status(403).json({ error: 'Geçersiz ders seçimi.' });
        }

        const weightSumRes = await db.query(
            'SELECT COALESCE(SUM(weight), 0) AS total FROM grades WHERE course_id = $1 AND user_id = $2',
            [course_id, req.user.id]
        );
        const currentTotal = Number(weightSumRes.rows[0].total);
        if (currentTotal + numericWeight > 100) {
            const remaining = Math.max(0, 100 - currentTotal);
            return res.status(400).json({
                error: `Bu dersin toplam etki yüzdesi %100'ü geçemez. (Mevcut: %${currentTotal}, Kalan: %${remaining})`
            });
        }

        const result = await db.query(
            `INSERT INTO grades (user_id, course_id, title, score, weight)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [
                req.user.id,
                course_id,
                title.trim(),
                numericScore,
                numericWeight
            ]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Not ekleme hatası:', error);
        res.status(500).json({ error: 'Not eklenirken hata oluştu.' });
    }
});

// Not güncelle
router.put('/:id', async (req, res) => {
    const { course_id, title, score, weight } = req.body;

    if (!course_id || !title || score === undefined || score === '') {
        return res.status(400).json({ error: 'Ders, sınav/ödev adı ve puan zorunludur.' });
    }

    const numericScore = Number(score);
    if (isNaN(numericScore) || numericScore < 0 || numericScore > 100) {
        return res.status(400).json({ error: 'Puan 0 ile 100 arasında olmalıdır.' });
    }

    const numericWeight = weight !== undefined && weight !== '' ? Number(weight) : 100;
    if (isNaN(numericWeight) || numericWeight <= 0 || numericWeight > 100) {
        return res.status(400).json({ error: 'Etki yüzdesi 1 ile 100 arasında olmalıdır.' });
    }

    try {
        const courseCheck = await db.query(
            'SELECT id FROM courses WHERE id = $1 AND user_id = $2',
            [course_id, req.user.id]
        );
        if (courseCheck.rows.length === 0) {
            return res.status(403).json({ error: 'Geçersiz ders seçimi.' });
        }

        const weightSumRes = await db.query(
            'SELECT COALESCE(SUM(weight), 0) AS total FROM grades WHERE course_id = $1 AND user_id = $2 AND id <> $3',
            [course_id, req.user.id, req.params.id]
        );
        const currentTotal = Number(weightSumRes.rows[0].total);
        if (currentTotal + numericWeight > 100) {
            const remaining = Math.max(0, 100 - currentTotal);
            return res.status(400).json({
                error: `Bu dersin toplam etki yüzdesi %100'ü geçemez. (Diğer notlar: %${currentTotal}, Kalan: %${remaining})`
            });
        }

        const result = await db.query(
            `UPDATE grades
             SET course_id = $1, title = $2, score = $3, weight = $4
             WHERE id = $5 AND user_id = $6
             RETURNING *`,
            [
                course_id,
                title.trim(),
                numericScore,
                numericWeight,
                req.params.id,
                req.user.id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Not bulunamadı.' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Not güncelleme hatası:', error);
        res.status(500).json({ error: 'Not güncellenirken hata oluştu.' });
    }
});

// Not sil
router.delete('/:id', async (req, res) => {
    try {
        const result = await db.query(
            'DELETE FROM grades WHERE id = $1 AND user_id = $2 RETURNING id',
            [req.params.id, req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Not bulunamadı.' });
        }
        res.json({ message: 'Not silindi.' });
    } catch (error) {
        console.error('Not silme hatası:', error);
        res.status(500).json({ error: 'Not silinirken hata oluştu.' });
    }
});

module.exports = router;