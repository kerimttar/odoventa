const express = require('express');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

// Tüm ödevleri getir (filtreleme destekli)
router.get('/', async (req, res) => {
    const { status, course_id, search } = req.query;
    const params = [req.user.id];
    let conditions = ['a.user_id = $1'];

    if (course_id) {
        params.push(course_id);
        conditions.push(`a.course_id = $${params.length}`);
    }

    if (status === 'completed') {
        conditions.push('a.is_completed = TRUE');
    } else if (status === 'pending') {
        conditions.push('a.is_completed = FALSE AND a.due_date >= NOW()');
    } else if (status === 'overdue') {
        conditions.push('a.is_completed = FALSE AND a.due_date < NOW()');
    }

    if (search && search.trim()) {
        params.push(`%${search.trim()}%`);
        conditions.push(`(a.title ILIKE $${params.length} OR c.course_name ILIKE $${params.length})`);
    }

    try {
        const query = `
            SELECT a.*, c.course_name, c.course_code, c.color AS course_color
            FROM assignments a
            JOIN courses c ON a.course_id = c.id
            WHERE ${conditions.join(' AND ')}
            ORDER BY a.is_completed ASC, a.due_date ASC
        `;
        const result = await db.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Ödev listeleme hatası:', error);
        res.status(500).json({ error: 'Ödevler yüklenirken hata oluştu.' });
    }
});

// Yeni ödev oluştur
router.post('/', async (req, res) => {
    const { course_id, title, description, due_date, priority } = req.body;

    if (!course_id || !title || !due_date) {
        return res.status(400).json({ error: 'Ders, başlık ve son teslim tarihi zorunludur.' });
    }

    try {
        // Seçilen ders gerçekten bu kullanıcıya mı ait kontrol et
        const courseCheck = await db.query(
            'SELECT id FROM courses WHERE id = $1 AND user_id = $2',
            [course_id, req.user.id]
        );
        if (courseCheck.rows.length === 0) {
            return res.status(403).json({ error: 'Geçersiz ders seçimi.' });
        }

        const result = await db.query(
            `INSERT INTO assignments (user_id, course_id, title, description, due_date, priority)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [
                req.user.id,
                course_id,
                title.trim(),
                description ? description.trim() : null,
                due_date,
                ['low', 'medium', 'high'].includes(priority) ? priority : 'medium'
            ]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Ödev ekleme hatası:', error);
        res.status(500).json({ error: 'Ödev eklenirken hata oluştu.' });
    }
});

// Ödev güncelle
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const { course_id, title, description, due_date, priority, is_completed } = req.body;

    if (!course_id || !title || !due_date) {
        return res.status(400).json({ error: 'Ders, başlık ve son teslim tarihi zorunludur.' });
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
            `UPDATE assignments
             SET course_id = $1, title = $2, description = $3, due_date = $4, priority = $5, is_completed = COALESCE($6, is_completed)
             WHERE id = $7 AND user_id = $8
             RETURNING *`,
            [
                course_id,
                title.trim(),
                description ? description.trim() : null,
                due_date,
                ['low', 'medium', 'high'].includes(priority) ? priority : 'medium',
                typeof is_completed === 'boolean' ? is_completed : null,
                id,
                req.user.id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Ödev bulunamadı veya yetkiniz yok.' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Ödev güncelleme hatası:', error);
        res.status(500).json({ error: 'Ödev güncellenirken hata oluştu.' });
    }
});

// Ödev tamamlandı / tamamlanmadı durumunu tek tıkla değiştir
router.patch('/:id/toggle', async (req, res) => {
    const { id } = req.params;

    try {
        const result = await db.query(
            `UPDATE assignments
             SET is_completed = NOT is_completed
             WHERE id = $1 AND user_id = $2
             RETURNING *`,
            [id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Ödev bulunamadı.' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Ödev durum değiştirme hatası:', error);
        res.status(500).json({ error: 'Durum güncellenirken hata oluştu.' });
    }
});

// Ödev sil
router.delete('/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const result = await db.query(
            'DELETE FROM assignments WHERE id = $1 AND user_id = $2 RETURNING id',
            [id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Ödev bulunamadı.' });
        }

        res.json({ message: 'Ödev silindi.', id: Number(id) });
    } catch (error) {
        console.error('Ödev silme hatası:', error);
        res.status(500).json({ error: 'Ödev silinirken hata oluştu.' });
    }
});

module.exports = router;