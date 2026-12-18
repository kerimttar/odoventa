const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// HTML karakterlerini temizleme (Mail XSS / HTML Injection koruması)
function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// --- RATE LIMITER AYARLARI ---
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 dakika
    max: 15, // 15 dakikada en fazla 15 deneme
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Çok fazla deneme yaptınız. Lütfen 15 dakika sonra tekrar deneyin.' }
});

const forgotPasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 dakika
    max: 5, // Brevo kotasını ve spam'i korumak için en fazla 5 kod talebi
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Çok fazla doğrulama kodu istediniz. Lütfen 15 dakika sonra tekrar deneyin.' }
});

const resetPasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 dakika
    max: 5, // 6 haneli koda brute-force denemesini engeller
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Çok fazla hatalı kod denemesi. Lütfen 15 dakika sonra tekrar deneyin.' }
});

// 1. Kayıt Olma: POST /api/auth/register
router.post('/register', authLimiter, async (req, res) => {
    const { full_name, email, password, education_level } = req.body;

    if (!full_name || !email || !password) {
        return res.status(400).json({ error: 'Ad soyad, e-posta ve şifre zorunludur.' });
    }

    if (password.length < 6) {
        return res.status(400).json({ error: 'Şifre en az 6 karakter olmalıdır.' });
    }

    try {
        const cleanEmail = email.toLowerCase().trim();
        const existingUser = await db.query('SELECT id FROM users WHERE email = $1', [cleanEmail]);
        if (existingUser.rows.length > 0) {
            return res.status(409).json({ error: 'Bu e-posta adresi zaten kayıtlı.' });
        }

        const saltRounds = 10;
        const password_hash = await bcrypt.hash(password, saltRounds);

        const newUser = await db.query(
            `INSERT INTO users (full_name, email, password_hash, education_level)
             VALUES ($1, $2, $3, $4)
             RETURNING id, full_name, email, education_level, created_at`,
            [full_name.trim(), cleanEmail, password_hash, education_level || 'universite']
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
router.post('/login', authLimiter, async (req, res) => {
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

// 6. Şifremi Unuttum (6 Haneli Kod Gönder - Brevo HTTP API): POST /api/auth/forgot-password
router.post('/forgot-password', forgotPasswordLimiter, async (req, res) => {
    const { email } = req.body;
    if (!email) {
        return res.status(400).json({ error: 'E-posta adresi zorunludur.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const genericMessage = 'Eğer bu e-posta adresi sistemimizde kayıtlıysa, 6 haneli doğrulama kodu gönderilmiştir.';

    try {
        const userResult = await db.query('SELECT id, full_name FROM users WHERE email = $1', [cleanEmail]);
        if (userResult.rows.length === 0) {
            // Kullanıcı enumerasyonunu önlemek için her zaman aynı mesajı döndür
            return res.json({ message: genericMessage });
        }

        const safeName = escapeHtml(userResult.rows[0].full_name);
        const code = crypto.randomInt(100000, 1000000).toString();
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 dakika geçerli

        await db.query(
            'UPDATE users SET reset_token = $1, reset_token_expires = $2 WHERE email = $3',
            [code, expiresAt, cleanEmail]
        );

        const mailResponse = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: {
                'accept': 'application/json',
                'api-key': process.env.BREVO_API_KEY,
                'content-type': 'application/json'
            },
            body: JSON.stringify({
                sender: { name: 'Odoventa', email: process.env.EMAIL_USER },
                to: [{ email: cleanEmail, name: userResult.rows[0].full_name }],
                subject: 'Odoventa - Şifre Sıfırlama Kodunuz',
                htmlContent: `
                    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #131129; color: #ffffff; border-radius: 12px;">
                        <h2 style="margin-top: 0; color: #818cf8;">Odoventa Şifre Sıfırlama</h2>
                        <p>Merhaba ${safeName},</p>
                        <p>Şifreni sıfırlamak için 6 haneli doğrulama kodun aşağıdadır:</p>
                        <div style="font-size: 32px; font-weight: bold; letter-spacing: 6px; text-align: center; padding: 16px; margin: 20px 0; background: rgba(255,255,255,0.08); border-radius: 8px; color: #a5b4fc;">
                            ${code}
                        </div>
                        <p style="font-size: 13px; color: #94a3b8;">Bu kod 15 dakika boyunca geçerlidir. Eğer bu talebi sen yapmadıysan bu e-postayı görmezden gelebilirsin.</p>
                    </div>
                `
            })
        });

        if (!mailResponse.ok) {
            const errText = await mailResponse.text();
            console.error('Brevo mail hatası:', errText);
            return res.status(500).json({ error: 'E-posta gönderilirken bir hata oluştu.' });
        }

        res.json({ message: genericMessage });
    } catch (error) {
        console.error('Forgot password hatası:', error);
        res.status(500).json({ error: 'E-posta gönderilirken bir hata oluştu.' });
    }
});

// 7. 6 Haneli Kod ile Şifre Sıfırla: POST /api/auth/reset-password
router.post('/reset-password', resetPasswordLimiter, async (req, res) => {
    const { email, code, new_password } = req.body;

    if (!email || !code || !new_password) {
        return res.status(400).json({ error: 'E-posta, doğrulama kodu ve yeni şifre zorunludur.' });
    }

    if (new_password.length < 6) {
        return res.status(400).json({ error: 'Yeni şifre en az 6 karakter olmalıdır.' });
    }

    try {
        const cleanEmail = email.toLowerCase().trim();
        const result = await db.query(
            `SELECT id, reset_token, reset_token_expires 
             FROM users 
             WHERE email = $1`,
            [cleanEmail]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({ error: 'E-posta veya doğrulama kodu hatalı.' });
        }

        const user = result.rows[0];

        if (!user.reset_token || user.reset_token !== code.trim()) {
            return res.status(400).json({ error: 'E-posta veya doğrulama kodu hatalı.' });
        }

        if (!user.reset_token_expires || new Date() > new Date(user.reset_token_expires)) {
            return res.status(400).json({ error: 'Doğrulama kodunun süresi dolmuş. Lütfen yeni kod isteyin.' });
        }

        const newHash = await bcrypt.hash(new_password, 10);
        await db.query(
            `UPDATE users 
             SET password_hash = $1, reset_token = NULL, reset_token_expires = NULL 
             WHERE id = $2`,
            [newHash, user.id]
        );

        res.json({ message: 'Şifreniz başarıyla sıfırlandı! Şimdi giriş yapabilirsiniz.' });
    } catch (error) {
        console.error('Reset password hatası:', error);
        res.status(500).json({ error: 'Sunucu hatası oluştu.' });
    }
});

// 8. Hesabı Kalıcı Olarak Sil (Transaction + Alt Tablo Temizliği): POST /api/auth/delete-account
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