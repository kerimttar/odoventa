const express = require('express');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

router.get('/', async (req, res) => {
    const userId = req.user.id;
    try {
        const [assignmentsRes, examsRes, gradesRes, studyDaysRes, studyByCourseRes] = await Promise.all([
            db.query(
                `SELECT a.*, c.course_name, c.course_code, c.color AS course_color
                 FROM assignments a
                 JOIN courses c ON a.course_id = c.id
                 WHERE a.user_id = $1`,
                [userId]
            ),
            db.query(
                `SELECT e.*, c.course_name, c.course_code, c.color AS course_color
                 FROM exams e
                 JOIN courses c ON e.course_id = c.id
                 WHERE e.user_id = $1
                 ORDER BY e.exam_date ASC`,
                [userId]
            ),
            db.query(
                `SELECT g.*, c.course_name, c.course_code, c.color AS course_color, c.ects
                 FROM grades g
                 JOIN courses c ON g.course_id = c.id
                 WHERE g.user_id = $1`,
                [userId]
            ),
            db.query(
                `SELECT DISTINCT TO_CHAR(study_date, 'YYYY-MM-DD') AS d
                 FROM study_sessions
                 WHERE user_id = $1
                 ORDER BY d DESC
                 LIMIT 60`,
                [userId]
            ),
            db.query(
                `SELECT COALESCE(c.course_name, 'Genel Çalışma') AS course_name,
                        COALESCE(c.color, '#6366F1') AS color,
                        SUM(st.duration_minutes)::int AS minutes
                 FROM study_sessions st
                 LEFT JOIN courses c ON st.course_id = c.id
                 WHERE st.user_id = $1
                 GROUP BY c.course_name, c.color
                 ORDER BY minutes DESC`,
                [userId]
            )
        ]);

        const now = new Date();
        const assignments = assignmentsRes.rows;
        const exams = examsRes.rows;
        const grades = gradesRes.rows;

        // 1. AKILLI ÖNCELİKLENDİRME (0-100 puan)
        const priorityWeights = { high: 40, medium: 22, low: 10 };
        const prioritizedTasks = assignments
            .filter(a => !a.is_completed)
            .map(a => {
                const due = new Date(a.due_date);
                const diffHours = (due - now) / (1000 * 60 * 60);
                let urgency = 5;
                if (diffHours < 0) urgency = 60;
                else if (diffHours <= 24) urgency = 50;
                else if (diffHours <= 72) urgency = 38;
                else if (diffHours <= 168) urgency = 25;
                else urgency = 12;

                const score = Math.min(100, urgency + (priorityWeights[a.priority] || 20));
                return {
                    ...a,
                    priority_score: score,
                    urgency_label: diffHours < 0 ? 'Gecikmiş!' : (diffHours <= 24 ? 'Bugün / Çok Acil' : (diffHours <= 72 ? 'Yakın (3 Gün)' : 'Planlanabilir'))
                };
            })
            .sort((a, b) => b.priority_score - a.priority_score);

        // 2. AKADEMİK PERFORMANS ANALİZİ
        const courseMap = {};
        const termMap = {};
        grades.forEach(g => {
            if (!courseMap[g.course_id]) {
                courseMap[g.course_id] = { course_name: g.course_name, course_code: g.course_code, color: g.course_color, wSum: 0, wTotal: 0 };
            }
            courseMap[g.course_id].wSum += Number(g.score) * Number(g.weight);
            courseMap[g.course_id].wTotal += Number(g.weight);

            const termKey = g.term || '2026-2027 Güz';
            if (!termMap[termKey]) termMap[termKey] = { term: termKey, sum: 0, count: 0 };
            termMap[termKey].sum += Number(g.score);
            termMap[termKey].count += 1;
        });

        const courseAverages = Object.values(courseMap)
            .filter(c => c.wTotal > 0)
            .map(c => ({ ...c, average: Number((c.wSum / c.wTotal).toFixed(2)) }))
            .sort((a, b) => b.average - a.average);

        const topCourses = courseAverages.slice(0, 3);
        const needsWorkCourses = [...courseAverages].reverse().filter(c => c.average < 65).slice(0, 3);
        const termComparison = Object.values(termMap).map(t => ({
            term: t.term,
            average: Number((t.sum / t.count).toFixed(2))
        }));

        // 3. MOTİVASYON: GÜNLÜK SERİ (STREAK)
        const studyDates = new Set(studyDaysRes.rows.map(r => r.d));
        let streak = 0;
        const cursor = new Date();
        const fmt = (d) => {
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        };
        // Bugün henüz çalışmadıysa dünden kontrol et
        if (!studyDates.has(fmt(cursor))) cursor.setDate(cursor.getDate() - 1);
        while (studyDates.has(fmt(cursor))) {
            streak += 1;
            cursor.setDate(cursor.getDate() - 1);
        }

        // 4. ROZETLER & KİLOMETRE TAŞLARI
        const completedCount = assignments.filter(a => a.is_completed).length;
        const totalMinutes = studyByCourseRes.rows.reduce((acc, r) => acc + r.minutes, 0);
        const badges = [
            { id: 'first_task', title: 'İlk Adım', desc: 'İlk ödevini tamamladın', unlocked: completedCount >= 1 },
            { id: 'task_5', title: 'İstikrarlı', desc: '5 ödev tamamladın', unlocked: completedCount >= 5 },
            { id: 'task_15', title: 'Ödev Avcısı', desc: '15 ödev tamamladın', unlocked: completedCount >= 15 },
            { id: 'streak_3', title: '3 Gün Seri', desc: 'Üst üste 3 gün çalıştın', unlocked: streak >= 3 },
            { id: 'streak_7', title: 'Haftalık Seri', desc: 'Üst üste 7 gün çalıştın', unlocked: streak >= 7 },
            { id: 'study_10h', title: '10 Saat Odak', desc: 'Toplam 600 dk çalıştın', unlocked: totalMinutes >= 600 }
        ];

        // 5. AKILLI ÖNERİLER
        const recommendations = [];
        const overdueCount = prioritizedTasks.filter(t => new Date(t.due_date) < now).length;
        if (overdueCount > 0) {
            recommendations.push({ type: 'warning', title: `${overdueCount} Gecikmiş Ödev`, text: 'Öncelik sıralamasında en üstteki gecikmiş ödevle başlayıp yükü hafiflet.' });
        }
        const soonExam = exams.find(ex => {
            const diffDays = (new Date(ex.exam_date) - now) / (1000 * 60 * 60 * 24);
            return diffDays >= 0 && diffDays <= 7;
        });
        if (soonExam) {
            const days = Math.max(0, Math.ceil((new Date(soonExam.exam_date) - now) / (1000 * 60 * 60 * 24)));
            recommendations.push({ type: 'info', title: `Yaklaşan Sınav: ${soonExam.course_name}`, text: `${soonExam.exam_type} sınavına ${days} gün kaldı. Bugün en az 2 Pomodoro (${days <= 2 ? '50-75 dk' : '50 dk'}) tekrar ayır.` });
        }
        if (needsWorkCourses.length > 0) {
            recommendations.push({ type: 'danger', title: `Gelişim Alanı: ${needsWorkCourses[0].course_name}`, text: `Ortalama ${needsWorkCourses[0].average}. Haftalık çalışma sürenin ağırlığını bu derse kaydırabilirsin.` });
        }
        if (totalMinutes < 120) {
            recommendations.push({ type: 'primary', title: 'Çalışma Yoğunluğu', text: 'Toplam çalışma süren düşük görünüyor. Günde 1 Pomodoro (25 dk) ile ritim yakalamaya başla.' });
        }
        if (recommendations.length === 0) {
            recommendations.push({ type: 'success', title: 'Süper Gidiyorsun', text: 'Eksik ödev ve acil sınav baskısı yok. Bu tempoyu korumak için aylık bir hedef ekleyebilirsin.' });
        }

        res.json({
            prioritizedTasks: prioritizedTasks.slice(0, 8),
            suggestedToday: prioritizedTasks.slice(0, 3),
            performance: {
                courseAverages,
                topCourses,
                needsWorkCourses,
                termComparison
            },
            streak,
            totalMinutes,
            completedCount,
            badges,
            recommendations,
            studyByCourse: studyByCourseRes.rows
        });
    } catch (error) {
        console.error('Insights hatası:', error);
        res.status(500).json({ error: 'Analiz verileri alınırken hata oluştu.' });
    }
});

module.exports = router;