const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// 1. Kayıt Olma: POST /api/auth/register
router.post('/register', async (req, res) => {
    const { full_name, email, password, education_level } = req.body;

    if (!full_name || !email || !password) {
        return res.status(400).json({ error: 'Ad soyad, e-posta ve şifre zorunludur.' });
    }

    if (password.length < 6) {
        return res.status(400).json({ error: 'Şifre en az 6 karakter olmalıdır.' });
    }

    try {
        const existingUser = await db.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase().trim()]);
        if (existingUser.rows.length > 0) {
            return res.status(409).json({ error: 'Bu e-posta adresi zaten kayıtlı.' });
        }

        const saltRounds = 10;
        const password_hash = await bcrypt.hash(password, saltRounds);

        const newUser = await db.query(
            `INSERT INTO users (full_name, email, password_hash, education_level)
             VALUES ($1, $2, $3, $4)
             RETURNING id, full_name, email, education_level, created_at`,
            [full_name.trim(), email.toLowerCase().trim(), password_hash, education_level || 'universite']
        );

        const user = newUser.rows[0];

        const token = jwt.sign(
            { id: user.id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(201).json({
            message: 'Kayıt başarılı.',
            token,
            user
        });
    } catch (error) {
        console.error('Register hatası:', error);
        res.status(500).json({ error: 'Sunucu hatası oluştu.' });
    }
});

// 2. Giriş Yapma: POST /api/auth/login
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'E-posta ve şifre zorunludur.' });
    }

    try {
        const result = await db.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase().trim()]);
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'E-posta veya şifre hatalı.' });
        }

        const user = result.rows[0];
        const isMatch = await bcrypt.compare(password, user.password_hash);

        if (!isMatch) {
            return res.status(401).json({ error: 'E-posta veya şifre hatalı.' });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            message: 'Giriş başarılı.',
            token,
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                education_level: user.education_level
            }
        });
    } catch (error) {
        console.error('Login hatası:', error);
        res.status(500).json({ error: 'Sunucu hatası oluştu.' });
    }
});

// 3. Aktif Kullanıcı Bilgisi: GET /api/auth/me
router.get('/me', authMiddleware, async (req, res) => {
    try {
        const result = await db.query(
            'SELECT id, full_name, email, education_level, created_at FROM users WHERE id = $1',
            [req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Auth me hatası:', error);
        res.status(500).json({ error: 'Sunucu hatası oluştu.' });
    }
});

// 4. Profil Bilgilerini Güncelle: PUT /api/auth/profile
router.put('/profile', authMiddleware, async (req, res) => {
    const { full_name, education_level } = req.body;

    if (!full_name || full_name.trim().length < 2) {
        return res.status(400).json({ error: 'Geçerli bir ad soyad giriniz.' });
    }

    try {
        const result = await db.query(
            `UPDATE users 
             SET full_name = $1, education_level = $2 
             WHERE id = $3 
             RETURNING id, full_name, email, education_level`,
            [full_name.trim(), education_level || 'universite', req.user.id]
        );

        res.json({
            message: 'Profil bilgileri güncellendi.',
            user: result.rows[0]
        });
    } catch (error) {
        console.error('Profil güncelleme hatası:', error);
        res.status(500).json({ error: 'Sunucu hatası oluştu.' });
    }
});

// 5. Şifre Güncelle: PUT /api/auth/password
router.put('/password', authMiddleware, async (req, res) => {
    const { current_password, new_password } = req.body;

    if (!current_password || !new_password) {
        return res.status(400).json({ error: 'Mevcut şifre ve yeni şifre zorunludur.' });
    }

    if (new_password.length < 6) {
        return res.status(400).json({ error: 'Yeni şifre en az 6 karakter olmalıdır.' });
    }

    try {
        const result = await db.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
        }

        const isMatch = await bcrypt.compare(current_password, result.rows[0].password_hash);
        if (!isMatch) {
            return res.status(401).json({ error: 'Mevcut şifreniz hatalı.' });
        }

        const newHash = await bcrypt.hash(new_password, 10);
        await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, req.user.id]);

        res.json({ message: 'Şifreniz başarıyla güncellendi.' });
    } catch (error) {
        console.error('Şifre güncelleme hatası:', error);
        res.status(500).json({ error: 'Sunucu hatası oluştu.' });
    }
});

// 6. Hesabı Kalıcı Olarak Sil (Transaction + Alt Tablo Temizliği): POST /api/auth/delete-account
router.post('/delete-account', authMiddleware, async (req, res) => {
    const { password } = req.body;

    if (!password) {
        return res.status(400).json({ error: 'Hesabı silmek için mevcut şifrenizi girmelisiniz.' });
    }

    const client = await db.pool.connect();
    try {
        const result = await client.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
        }

        const isMatch = await bcrypt.compare(password, result.rows[0].password_hash);
        if (!isMatch) {
            return res.status(401).json({ error: 'Girdiğiniz şifre hatalı.' });
        }

        await client.query('BEGIN');
        await client.query('DELETE FROM study_sessions WHERE user_id = $1', [req.user.id]);
        await client.query('DELETE FROM schedules WHERE user_id = $1', [req.user.id]);
        await client.query('DELETE FROM grades WHERE user_id = $1', [req.user.id]);
        await client.query('DELETE FROM exams WHERE user_id = $1', [req.user.id]);
        await client.query('DELETE FROM assignments WHERE user_id = $1', [req.user.id]);
        await client.query('DELETE FROM courses WHERE user_id = $1', [req.user.id]);
        await client.query('DELETE FROM users WHERE id = $1', [req.user.id]);
        await client.query('COMMIT');

        res.json({ message: 'Hesabınız ve tüm verileriniz kalıcı olarak silindi.' });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Hesap silme hatası:', error);
        res.status(500).json({ error: 'Hesap silinirken sunucu hatası oluştu.' });
    } finally {
        client.release();
    }
});

module.exports = router;