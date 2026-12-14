const express = require('express');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

router.get('/', async (req, res) => {
    const userId = req.user.id;

    try {
        const [courseCountRes, assignmentStatsRes, upcomingRes, overdueRes, recentRes] = await Promise.all([
            // 1. Toplam ders sayısı
            db.query('SELECT COUNT(*)::int AS count FROM courses WHERE user_id = $1', [userId]),

            // 2. Bekleyen, tamamlanan ve gecikmiş ödev sayıları
            db.query(
                `SELECT 
                    COUNT(*) FILTER (WHERE is_completed = FALSE AND due_date >= NOW())::int AS pending,
                    COUNT(*) FILTER (WHERE is_completed = TRUE)::int AS completed,
                    COUNT(*) FILTER (WHERE is_completed = FALSE AND due_date < NOW())::int AS overdue
                 FROM assignments
                 WHERE user_id = $1`,
                [userId]
            ),

            // 3. Yaklaşan teslim tarihleri (İlk 5)
            db.query(
                `SELECT a.*, c.course_name, c.course_code, c.color AS course_color
                 FROM assignments a
                 JOIN courses c ON a.course_id = c.id
                 WHERE a.user_id = $1 AND a.is_completed = FALSE AND a.due_date >= NOW()
                 ORDER BY a.due_date ASC
                 LIMIT 5`,
                [userId]
            ),

            // 4. Gecikmiş ödevler (İlk 5)
            db.query(
                `SELECT a.*, c.course_name, c.course_code, c.color AS course_color
                 FROM assignments a
                 JOIN courses c ON a.course_id = c.id
                 WHERE a.user_id = $1 AND a.is_completed = FALSE AND a.due_date < NOW()
                 ORDER BY a.due_date ASC
                 LIMIT 5`,
                [userId]
            ),

            // 5. Son eklenen ödevler (İlk 5)
            db.query(
                `SELECT a.*, c.course_name, c.course_code, c.color AS course_color
                 FROM assignments a
                 JOIN courses c ON a.course_id = c.id
                 WHERE a.user_id = $1
                 ORDER BY a.created_at DESC
                 LIMIT 5`,
                [userId]
            )
        ]);

        res.json({
            stats: {
                totalCourses: courseCountRes.rows[0].count,
                pendingAssignments: assignmentStatsRes.rows[0].pending,
                completedAssignments: assignmentStatsRes.rows[0].completed,
                overdueAssignments: assignmentStatsRes.rows[0].overdue
            },
            upcoming: upcomingRes.rows,
            overdue: overdueRes.rows,
            recent: recentRes.rows
        });
    } catch (error) {
        console.error('Dashboard hatası:', error);
        res.status(500).json({ error: 'Dashboard verileri alınırken hata oluştu.' });
    }
});

module.exports = router;