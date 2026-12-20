const express = require('express');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

// Tüm hedefleri getir (aktif + geçmiş) ve canlı ilerleme yüzdesiyle döndür
router.get('/', async (req, res) => {
    const userId = req.user.id;
    try {
        const [goalsRes, studyRes, tasksRes] = await Promise.all([
            db.query(
                `SELECT * FROM goals WHERE user_id = $1 ORDER BY is_completed ASC, period_date DESC, created_at DESC`,
                [userId]
            ),
            db.query(
                `SELECT
                    COALESCE(SUM(duration_minutes) FILTER (WHERE study_date = CURRENT_DATE), 0)::int AS today_minutes,
                    COALESCE(SUM(duration_minutes) FILTER (WHERE study_date >= CURRENT_DATE - INTERVAL '6 days'), 0)::int AS week_minutes,
                    COALESCE(SUM(duration_minutes) FILTER (WHERE date_trunc('month', study_date) = date_trunc('month', CURRENT_DATE)), 0)::int AS month_minutes
                 FROM study_sessions WHERE user_id = $1`,
                [userId]
            ),
            db.query(
                `SELECT
                    COUNT(*) FILTER (WHERE is_completed = TRUE AND DATE(due_date) = CURRENT_DATE)::int AS today_tasks,
                    COUNT(*) FILTER (WHERE is_completed = TRUE AND due_date >= CURRENT_DATE - INTERVAL '6 days')::int AS week_tasks,
                    COUNT(*) FILTER (WHERE is_completed = TRUE AND date_trunc('month', due_date) = date_trunc('month', CURRENT_DATE))::int AS month_tasks
                 FROM assignments WHERE user_id = $1`,
                [userId]
            )
        ]);

        const s = studyRes.rows[0];
        const t = tasksRes.rows[0];

        const enriched = goalsRes.rows.map(g => {
            let liveCurrent = Number(g.current_value || 0);
            if (!g.is_completed) {
                if (g.metric_type === 'minutes') {
                    liveCurrent = g.goal_type === 'daily' ? s.today_minutes : (g.goal_type === 'weekly' ? s.week_minutes : s.month_minutes);
                } else if (g.metric_type === 'tasks') {
                    liveCurrent = g.goal_type === 'daily' ? t.today_tasks : (g.goal_type === 'weekly' ? t.week_tasks : t.month_tasks);
                }
            }
            const target = Math.max(1, Number(g.target_value));
            const progress = Math.min(100, Math.round((liveCurrent / target) * 100));
            return { ...g, live_current: liveCurrent, progress_pct: progress };
        });

        res.json(enriched);
    } catch (error) {
        console.error('Hedef listeleme hatası:', error);
        res.status(500).json({ error: 'Hedefler yüklenirken hata oluştu.' });
    }
});

// Yeni hedef ekle
router.post('/', async (req, res) => {
    const { title, goal_type, metric_type, target_value, period_date } = req.body;
    if (!title || !title.trim() || !target_value || Number(target_value) <= 0) {
        return res.status(400).json({ error: 'Başlık ve geçerli bir hedef değeri zorunludur.' });
    }
    try {
        const result = await db.query(
            `INSERT INTO goals (user_id, title, goal_type, metric_type, target_value, period_date)
             VALUES ($1, $2, $3, $4, $5, COALESCE($6, CURRENT_DATE))
             RETURNING *`,
            [
                req.user.id,
                title.trim(),
                ['daily', 'weekly', 'monthly'].includes(goal_type) ? goal_type : 'daily',
                ['minutes', 'tasks', 'custom'].includes(metric_type) ? metric_type : 'minutes',
                Number(target_value),
                period_date || null
            ]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Hedef ekleme hatası:', error);
        res.status(500).json({ error: 'Hedef eklenirken hata oluştu.' });
    }
});

// Hedef tamamlandı/aktif durumunu değiştir
router.patch('/:id/toggle', async (req, res) => {
    try {
        const result = await db.query(
            `UPDATE goals SET is_completed = NOT is_completed WHERE id = $1 AND user_id = $2 RETURNING *`,
            [req.params.id, req.user.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Hedef bulunamadı.' });
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Hedef güncelleme hatası:', error);
        res.status(500).json({ error: 'Hedef güncellenirken hata oluştu.' });
    }
});

// Hedef sil
router.delete('/:id', async (req, res) => {
    try {
        const result = await db.query(
            'DELETE FROM goals WHERE id = $1 AND user_id = $2 RETURNING id',
            [req.params.id, req.user.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Hedef bulunamadı.' });
        res.json({ message: 'Hedef silindi.' });
    } catch (error) {
        console.error('Hedef silme hatası:', error);
        res.status(500).json({ error: 'Hedef silinirken hata oluştu.' });
    }
});

module.exports = router;