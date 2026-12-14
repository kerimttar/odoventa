const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const courseRoutes = require('./routes/courseRoutes');
const assignmentRoutes = require('./routes/assignmentRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const examRoutes = require('./routes/examRoutes');
const gradeRoutes = require('./routes/gradeRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');
const studyRoutes = require('./routes/studyRoutes');

const app = express();

// Middleware'ler
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API Rotaları
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/grades', gradeRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/study', studyRoutes);

// Test endpoint'i
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', app: 'Odoventa API çalışıyor' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Odoventa sunucusu http://localhost:${PORT} adresinde çalışıyor.`);
});