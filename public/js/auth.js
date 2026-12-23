if (api.getToken()) {
    window.location.href = '/dashboard.html';
}

// --- DİNAMİK BİLGİ & MOTİVASYON SLIDER'I ---
const slides = [
    {
        tag: 'VERİMLİ ÇALIŞMA',
        title: 'Küçük Adımlar, Büyük Sonuçlar',
        text: 'Büyük projeleri ve dönem ödevlerini küçük parçalara bölerek teslim tarihinden günler önce rahatça bitirebilirsin.'
    },
    {
        tag: 'RENK KODLAMASI',
        title: 'Görsel Hafızanı Güçlendir',
        text: 'Her dersine farklı bir renk atayarak hangi dersten kaç ödevin kaldığını tek bakışta ayırt et.'
    },
    {
        tag: 'ÖNCELİK YÖNETİMİ',
        title: 'Önce En Kritik Görevi Bitir',
        text: 'Yüksek öncelikli ödevlerini günün enerjisi en yüksek saatlerine koyarak stresi sıfıra indir.'
    },
    {
        tag: 'HER KADEMEYE UYGUN',
        title: 'İlkokuldan Üniversiteye Tam Kontrol',
        text: 'İster ders koduyla üniversite derslerini takip et, ister günlük okul ödevlerini düzenli listele.'
    }
];

let currentSlide = 0;
const sliderTag = document.getElementById('sliderTag');
const sliderTitle = document.getElementById('sliderTitle');
const sliderText = document.getElementById('sliderText');
const sliderDots = document.getElementById('sliderDots');
const sliderCounter = document.getElementById('sliderCounter');

function renderDots() {
    sliderDots.innerHTML = slides.map((_, idx) =>
        `<span class="slider-dot ${idx === currentSlide ? 'active' : ''}" onclick="goToSlide(${idx})"></span>`
    ).join('');
}

function updateSlide(index) {
    currentSlide = (index + slides.length) % slides.length;
    sliderTag.style.opacity = 0;
    sliderTitle.style.opacity = 0;
    sliderText.style.opacity = 0;

    setTimeout(() => {
        sliderTag.textContent = slides[currentSlide].tag;
        sliderTitle.textContent = slides[currentSlide].title;
        sliderText.textContent = slides[currentSlide].text;
        sliderTag.style.opacity = 1;
        sliderTitle.style.opacity = 1;
        sliderText.style.opacity = 1;
        renderDots();
        if (sliderCounter) {
            sliderCounter.textContent = `${currentSlide + 1}/${slides.length}`;
        }
    }, 180);
}

window.goToSlide = function(idx) {
    updateSlide(idx);
    resetAutoSlide();
};

document.getElementById('prevSlide').addEventListener('click', () => {
    updateSlide(currentSlide - 1);
    resetAutoSlide();
});

document.getElementById('nextSlide').addEventListener('click', () => {
    updateSlide(currentSlide + 1);
    resetAutoSlide();
});

let slideInterval = setInterval(() => updateSlide(currentSlide + 1), 5000);

function resetAutoSlide() {
    clearInterval(slideInterval);
    slideInterval = setInterval(() => updateSlide(currentSlide + 1), 5000);
}

const sliderCard = document.querySelector('.info-slider-card');
if (sliderCard) {
    sliderCard.addEventListener('mouseenter', () => clearInterval(slideInterval));
    sliderCard.addEventListener('mouseleave', () => resetAutoSlide());
}

renderDots();
if (sliderCounter) sliderCounter.textContent = `1/${slides.length}`;

// --- YARDIMCI FONKSİYONLAR ---
const EYE_OPEN_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const EYE_OFF_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;

document.querySelectorAll('.toggle-password-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.target);
        if (!input) return;
        const isPassword = input.type === 'password';
        input.type = isPassword ? 'text' : 'password';
        btn.innerHTML = isPassword ? EYE_OFF_SVG : EYE_OPEN_SVG;
        btn.setAttribute('aria-label', isPassword ? 'Şifreyi gizle' : 'Şifreyi göster');
    });
});

function animateForm(formEl) {
    if (!formEl) return;
    formEl.classList.remove('form-fade-in');
    void formEl.offsetWidth;
    formEl.classList.add('form-fade-in');
}

function setButtonLoading(btn, isLoading, loadingText, defaultText) {
    if (!btn) return;
    btn.disabled = isLoading;
    btn.innerHTML = isLoading
        ? `<span class="btn-spinner"></span><span>${loadingText}</span>`
        : defaultText;
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function formatErrorMessage(err) {
    const msg = err?.message || '';
    if (msg === 'Failed to fetch' || msg.includes('NetworkError')) {
        return 'Sunucuya bağlanılamadı. İnternet bağlantını kontrol edip tekrar dene.';
    }
    return msg || 'Beklenmeyen bir hata oluştu. Lütfen tekrar dene.';
}

// 6 haneli kod alanlarına sadece rakam girilsin
['resetCode', 'verifyCode'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
        el.addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
        });
    }
});

// --- FORM SEKME VE İŞLEMLERİ ---
const authTabs = document.getElementById('authTabs');
const tabLogin = document.getElementById('tabLogin');
const tabRegister = document.getElementById('tabRegister');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const forgotForm = document.getElementById('forgotForm');
const resetForm = document.getElementById('resetForm');
const verifyForm = document.getElementById('verifyForm');
const authError = document.getElementById('authError');
const authSuccess = document.getElementById('authSuccess');
const authHeading = document.getElementById('authHeading');
const authSubheading = document.getElementById('authSubheading');

function showError(msg) {
    authSuccess.style.display = 'none';
    authError.textContent = msg;
    authError.style.display = 'block';
}

function showSuccess(msg) {
    authError.style.display = 'none';
    authSuccess.textContent = msg;
    authSuccess.style.display = 'block';
}

function hideAlerts() {
    authError.style.display = 'none';
    authSuccess.style.display = 'none';
}

function hideAllForms() {
    loginForm.style.display = 'none';
    registerForm.style.display = 'none';
    forgotForm.style.display = 'none';
    resetForm.style.display = 'none';
    if (verifyForm) verifyForm.style.display = 'none';
}

function switchToLogin(prefillEmail = '') {
    hideAllForms();
    if (authTabs) authTabs.style.display = 'grid';
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
    loginForm.style.display = 'block';
    animateForm(loginForm);
    authHeading.textContent = 'Tekrar Hoş Geldin';
    authSubheading.textContent = 'Hesabına giriş yap ve bugünkü ödevlerini kontrol et.';
    if (prefillEmail) {
        document.getElementById('loginEmail').value = prefillEmail;
        document.getElementById('loginPassword').value = '';
    }
}

function switchToVerify(email, infoMessage = '') {
    if (!verifyForm) return;
    hideAllForms();
    if (authTabs) authTabs.style.display = 'none';
    verifyForm.style.display = 'block';
    animateForm(verifyForm);
    document.getElementById('verifyEmailDisplay').value = email;
    document.getElementById('verifyCode').value = '';
    authHeading.textContent = 'E-posta Doğrulama';
    authSubheading.textContent = 'E-posta adresine gönderdiğimiz 6 haneli doğrulama kodunu gir.';
    if (infoMessage) {
        showSuccess(infoMessage);
    }
}

tabLogin.addEventListener('click', () => {
    switchToLogin();
    hideAlerts();
});

tabRegister.addEventListener('click', () => {
    hideAllForms();
    if (authTabs) authTabs.style.display = 'grid';
    tabRegister.classList.add('active');
    tabLogin.classList.remove('active');
    registerForm.style.display = 'block';
    animateForm(registerForm);
    authHeading.textContent = 'Aramıza Katıl';
    authSubheading.textContent = 'Ücretsiz hesabını oluştur, derslerini ve ödevlerini düzene sok.';
    hideAlerts();
});

// Şifremi Unuttum Ekranına Geçiş
document.getElementById('btnShowForgot').addEventListener('click', () => {
    hideAllForms();
    hideAlerts();
    if (authTabs) authTabs.style.display = 'none';
    forgotForm.style.display = 'block';
    animateForm(forgotForm);
    authHeading.textContent = 'Şifreni mi Unuttun?';
    authSubheading.textContent = 'Kayıtlı e-posta adresine 6 haneli doğrulama kodu göndereceğiz.';
});

['btnBackToLogin1', 'btnBackToLogin2', 'btnBackToLogin3'].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) {
        btn.addEventListener('click', () => {
            switchToLogin();
            hideAlerts();
        });
    }
});

// 1. Giriş Yap (Beni Hatırla destekli)
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlerts();

    const btn = document.getElementById('btnLoginSubmit');
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const rememberEl = document.getElementById('rememberMe');
    const remember = rememberEl ? rememberEl.checked : true;

    if (!email) {
        showError('Lütfen e-posta adresini gir.');
        document.getElementById('loginEmail').focus();
        return;
    }
    if (!isValidEmail(email)) {
        showError('Lütfen geçerli bir e-posta adresi gir (örn. ad@ornek.com).');
        document.getElementById('loginEmail').focus();
        return;
    }
    if (!password) {
        showError('Lütfen şifreni gir.');
        document.getElementById('loginPassword').focus();
        return;
    }

    setButtonLoading(btn, true, 'Giriş yapılıyor...', 'Panele Giriş Yap');

    try {
        const data = await api.post('/auth/login', { email, password, remember });
        api.setSession(data.token, data.user, remember);
        showSuccess('Giriş başarılı! Panele yönlendiriliyorsun...');
        setTimeout(() => {
            window.location.href = '/dashboard.html';
        }, 500);
    } catch (err) {
        if (err.data?.requiresVerification && verifyForm) {
            switchToVerify(err.data.email || email);
            showError(err.message || 'Giriş yapmadan önce e-posta adresini doğrulamalısın.');
        } else {
            showError(formatErrorMessage(err));
        }
        setButtonLoading(btn, false, '', 'Panele Giriş Yap');
    }
});

// 2. Kayıt Ol
registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlerts();

    const btn = document.getElementById('btnRegisterSubmit');
    const full_name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const education_level = document.getElementById('regLevel').value;
    const password = document.getElementById('regPassword').value;
    const kvkkChecked = document.getElementById('regKvkk').checked;

    if (!full_name || full_name.length < 2) {
        showError('Lütfen ad ve soyadını eksiksiz gir.');
        document.getElementById('regName').focus();
        return;
    }
    if (!email || !isValidEmail(email)) {
        showError('Lütfen geçerli bir e-posta adresi gir.');
        document.getElementById('regEmail').focus();
        return;
    }
    if (!password || password.length < 6) {
        showError('Şifren en az 6 karakter olmalıdır.');
        document.getElementById('regPassword').focus();
        return;
    }
    if (!kvkkChecked) {
        showError('Devam etmek için KVKK Aydınlatma Metni ve kullanım koşullarını onaylamalısın.');
        return;
    }

    setButtonLoading(btn, true, 'Hesap oluşturuluyor...', 'Ücretsiz Hesap Oluştur');

    try {
        const data = await api.post('/auth/register', {
            full_name,
            email,
            education_level,
            password
        });

        registerForm.reset();

        if (data.requiresVerification && verifyForm) {
            switchToVerify(
                data.email || email,
                data.message || 'Kayıt oluşturuldu! E-posta adresine gönderilen 6 haneli kodu gir.'
            );
            startVerifyResendCooldown(60);
        } else {
            switchToLogin(email);
            showSuccess(data.message || 'Kayıt başarıyla tamamlandı! Şimdi şifrenle giriş yapabilirsin.');
        }
    } catch (err) {
        showError(formatErrorMessage(err));
    } finally {
        setButtonLoading(btn, false, '', 'Ücretsiz Hesap Oluştur');
    }
});

// 2b. E-posta Doğrulama (6 Haneli Kod)
if (verifyForm) {
    verifyForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideAlerts();

        const btn = document.getElementById('btnVerifyEmail');
        const email = document.getElementById('verifyEmailDisplay').value.trim();
        const code = document.getElementById('verifyCode').value.trim();

        if (code.length !== 6) {
            showError('Lütfen e-postana gelen 6 haneli doğrulama kodunu eksiksiz gir.');
            document.getElementById('verifyCode').focus();
            return;
        }

        setButtonLoading(btn, true, 'Doğrulanıyor...', 'Hesabımı Doğrula');

        try {
            const data = await api.post('/auth/verify-email', { email, code });
            verifyForm.reset();
            switchToLogin(email);
            showSuccess(data.message || 'E-posta adresin başarıyla doğrulandı! Şimdi giriş yapabilirsin.');
        } catch (err) {
            showError(formatErrorMessage(err));
        } finally {
            setButtonLoading(btn, false, '', 'Hesabımı Doğrula');
        }
    });
}

// 2c. E-posta Doğrulama Kodunu Tekrar Gönder
let verifyResendCooldown = 0;
let verifyResendTimer = null;
const btnResendVerify = document.getElementById('btnResendVerify');

function startVerifyResendCooldown(seconds = 60) {
    if (!btnResendVerify) return;
    verifyResendCooldown = seconds;
    btnResendVerify.disabled = true;
    btnResendVerify.textContent = `Tekrar gönder (${verifyResendCooldown}s)`;
    clearInterval(verifyResendTimer);
    verifyResendTimer = setInterval(() => {
        verifyResendCooldown--;
        if (verifyResendCooldown <= 0) {
            clearInterval(verifyResendTimer);
            btnResendVerify.disabled = false;
            btnResendVerify.textContent = 'Kodu tekrar gönder';
        } else {
            btnResendVerify.textContent = `Tekrar gönder (${verifyResendCooldown}s)`;
        }
    }, 1000);
}

if (btnResendVerify) {
    btnResendVerify.addEventListener('click', async () => {
        hideAlerts();
        const email = document.getElementById('verifyEmailDisplay').value.trim();
        if (!email) return;

        btnResendVerify.disabled = true;
        btnResendVerify.textContent = 'Gönderiliyor...';

        try {
            const data = await api.post('/auth/resend-verification', { email });
            showSuccess(data.message || 'Yeni doğrulama kodu e-posta adresine gönderildi.');
            startVerifyResendCooldown(60);
        } catch (err) {
            showError(formatErrorMessage(err));
            btnResendVerify.disabled = false;
            btnResendVerify.textContent = 'Kodu tekrar gönder';
        }
    });
}

// 3. Şifremi Unuttum: 6 Haneli Kod İste
forgotForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlerts();

    const btn = document.getElementById('btnSendCode');
    const email = document.getElementById('forgotEmail').value.trim();

    if (!email || !isValidEmail(email)) {
        showError('Lütfen kayıtlı ve geçerli bir e-posta adresi gir.');
        document.getElementById('forgotEmail').focus();
        return;
    }

    setButtonLoading(btn, true, 'Kod gönderiliyor...', 'Doğrulama Kodu Gönder');

    try {
        const data = await api.post('/auth/forgot-password', { email });
        hideAllForms();
        resetForm.style.display = 'block';
        animateForm(resetForm);
        document.getElementById('resetEmailDisplay').value = email;
        authHeading.textContent = 'Doğrulama Kodu';
        authSubheading.textContent = 'E-posta adresine gelen 6 haneli kodu ve yeni şifreni gir.';
        showSuccess(data.message || '6 haneli kod e-posta adresine gönderildi.');
    } catch (err) {
        showError(formatErrorMessage(err));
    } finally {
        setButtonLoading(btn, false, '', 'Doğrulama Kodu Gönder');
    }
});

// 3b. Şifre Sıfırlama Kodunu Tekrar Gönder
let resendCooldown = 0;
let resendTimer = null;
const btnResendCode = document.getElementById('btnResendCode');

function startResendCooldown(seconds = 60) {
    if (!btnResendCode) return;
    resendCooldown = seconds;
    btnResendCode.disabled = true;
    btnResendCode.textContent = `Tekrar gönder (${resendCooldown}s)`;
    clearInterval(resendTimer);
    resendTimer = setInterval(() => {
        resendCooldown--;
        if (resendCooldown <= 0) {
            clearInterval(resendTimer);
            btnResendCode.disabled = false;
            btnResendCode.textContent = 'Kodu tekrar gönder';
        } else {
            btnResendCode.textContent = `Tekrar gönder (${resendCooldown}s)`;
        }
    }, 1000);
}

if (btnResendCode) {
    btnResendCode.addEventListener('click', async () => {
        hideAlerts();
        const email = document.getElementById('resetEmailDisplay').value.trim();
        if (!email) return;

        btnResendCode.disabled = true;
        btnResendCode.textContent = 'Gönderiliyor...';

        try {
            const data = await api.post('/auth/forgot-password', { email });
            showSuccess(data.message || 'Yeni doğrulama kodu gönderildi.');
            startResendCooldown(60);
        } catch (err) {
            showError(formatErrorMessage(err));
            btnResendCode.disabled = false;
            btnResendCode.textContent = 'Kodu tekrar gönder';
        }
    });
}

// 4. 6 Haneli Kod ile Şifreyi Güncelle
resetForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlerts();

    const btn = document.getElementById('btnResetPassword');
    const email = document.getElementById('resetEmailDisplay').value.trim();
    const code = document.getElementById('resetCode').value.trim();
    const new_password = document.getElementById('resetNewPassword').value;

    if (code.length !== 6) {
        showError('Lütfen e-postana gelen 6 haneli doğrulama kodunu eksiksiz gir.');
        document.getElementById('resetCode').focus();
        return;
    }
    if (!new_password || new_password.length < 6) {
        showError('Yeni şifren en az 6 karakter olmalıdır.');
        document.getElementById('resetNewPassword').focus();
        return;
    }

    setButtonLoading(btn, true, 'Güncelleniyor...', 'Şifremi Güncelle');

    try {
        const data = await api.post('/auth/reset-password', { email, code, new_password });
        resetForm.reset();
        switchToLogin(email);
        showSuccess(data.message || 'Şifren başarıyla güncellendi! Şimdi giriş yapabilirsin.');
    } catch (err) {
        showError(formatErrorMessage(err));
    } finally {
        setButtonLoading(btn, false, '', 'Şifremi Güncelle');
    }
});

// 5. Tek Tıkla Demo Girişi
const btnDemoLogin = document.getElementById('btnDemoLogin');
if (btnDemoLogin) {
    btnDemoLogin.addEventListener('click', async () => {
        hideAlerts();
        setButtonLoading(btnDemoLogin, true, 'Demo açılıyor...', 'Demo Hesapla Tek Tıkla İncele');

        try {
            const data = await api.post('/auth/demo', {});
            api.setSession(data.token, data.user, false);
            showSuccess('Demo hesabına giriş yapıldı! Panele yönlendiriliyorsun...');
            setTimeout(() => {
                window.location.href = '/dashboard.html';
            }, 400);
        } catch (err) {
            showError(formatErrorMessage(err));
            setButtonLoading(btnDemoLogin, false, '', 'Demo Hesapla Tek Tıkla İncele');
        }
    });
}