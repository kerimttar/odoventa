const express = require('express');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

// Tüm dersleri getir (ödev sayıları ve devamsızlık bilgileriyle birlikte)
router.get('/', async (req, res) => {
    try {
        const result = await db.query(
            `SELECT c.*, 
                    COUNT(DISTINCT a.id)::int AS total_assignments,
                    COUNT(DISTINCT a.id) FILTER (WHERE a.is_completed = FALSE)::int AS pending_assignments,
                    COUNT(DISTINCT ab.id)::int AS total_absences,
                    COALESCE(
                        (SELECT json_agg(
                            json_build_object(
                                'id', ab2.id,
                                'absence_date', ab2.absence_date,
                                'notes', ab2.notes
                            ) ORDER BY ab2.absence_date DESC, ab2.created_at DESC
                        )
                        FROM absences ab2
                        WHERE ab2.course_id = c.id AND ab2.user_id = $1),
                        '[]'::json
                    ) AS absences
             FROM courses c
             LEFT JOIN assignments a ON c.id = a.course_id
             LEFT JOIN absences ab ON c.id = ab.course_id AND ab.user_id = $1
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
    const { course_code, course_name, color, max_absences, instructor, ects } = req.body;

    if (!course_name || !course_name.trim()) {
        return res.status(400).json({ error: 'Ders adı zorunludur.' });
    }

    let parsedMaxAbsences = null;
    if (max_absences !== undefined && max_absences !== null && max_absences !== '') {
        parsedMaxAbsences = Number(max_absences);
        if (!Number.isInteger(parsedMaxAbsences) || parsedMaxAbsences < 0) {
            return res.status(400).json({ error: 'Devamsızlık sınırı 0 veya pozitif bir tam sayı olmalıdır.' });
        }
    }

    let parsedEcts = null;
    if (ects !== undefined && ects !== null && ects !== '') {
        parsedEcts = Number(ects);
        if (isNaN(parsedEcts) || parsedEcts < 0 || parsedEcts > 30) {
            return res.status(400).json({ error: 'Kredi / AKTS 0 ile 30 arasında olmalıdır.' });
        }
    }

    try {
        const result = await db.query(
            `INSERT INTO courses (user_id, course_code, course_name, color, max_absences, instructor, ects)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [
                req.user.id,
                course_code ? course_code.trim().toUpperCase() : null,
                course_name.trim(),
                color || '#3B82F6',
                parsedMaxAbsences,
                instructor && instructor.trim() ? instructor.trim() : null,
                parsedEcts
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
    const { course_code, course_name, color, max_absences, instructor, ects } = req.body;

    if (!course_name || !course_name.trim()) {
        return res.status(400).json({ error: 'Ders adı zorunludur.' });
    }

    let parsedMaxAbsences = null;
    if (max_absences !== undefined && max_absences !== null && max_absences !== '') {
        parsedMaxAbsences = Number(max_absences);
        if (!Number.isInteger(parsedMaxAbsences) || parsedMaxAbsences < 0) {
            return res.status(400).json({ error: 'Devamsızlık sınırı 0 veya pozitif bir tam sayı olmalıdır.' });
        }
    }

    let parsedEcts = null;
    if (ects !== undefined && ects !== null && ects !== '') {
        parsedEcts = Number(ects);
        if (isNaN(parsedEcts) || parsedEcts < 0 || parsedEcts > 30) {
            return res.status(400).json({ error: 'Kredi / AKTS 0 ile 30 arasında olmalıdır.' });
        }
    }

    try {
        const result = await db.query(
            `UPDATE courses 
             SET course_code = $1, course_name = $2, color = $3, max_absences = $4, instructor = $5, ects = $6
             WHERE id = $7 AND user_id = $8
             RETURNING *`,
            [
                course_code ? course_code.trim().toUpperCase() : null,
                course_name.trim(),
                color || '#3B82F6',
                parsedMaxAbsences,
                instructor && instructor.trim() ? instructor.trim() : null,
                parsedEcts,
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

        res.json({ message: 'Ders ve bağlı kayıtlar silindi.', id: Number(id) });
    } catch (error) {
        console.error('Ders silme hatası:', error);
        res.status(500).json({ error: 'Ders silinirken hata oluştu.' });
    }
});

module.exports = router;