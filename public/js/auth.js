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

function renderDots() {
    sliderDots.innerHTML = slides.map((_, idx) =>
        `<span class="slider-dot ${idx === currentSlide ? 'active' : ''}" onclick="goToSlide(${idx})"></span>`
    ).join('');
}

function updateSlide(index) {
    currentSlide = (index + slides.length) % slides.length;
    sliderText.style.opacity = 0;

    setTimeout(() => {
        sliderTag.textContent = slides[currentSlide].tag;
        sliderTitle.textContent = slides[currentSlide].title;
        sliderText.textContent = slides[currentSlide].text;
        sliderText.style.opacity = 1;
        renderDots();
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

renderDots();

// --- FORM SEKME VE İŞLEMLERİ ---
const authTabs = document.getElementById('authTabs');
const tabLogin = document.getElementById('tabLogin');
const tabRegister = document.getElementById('tabRegister');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const forgotForm = document.getElementById('forgotForm');
const resetForm = document.getElementById('resetForm');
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
}

function switchToLogin(prefillEmail = '') {
    hideAllForms();
    if (authTabs) authTabs.style.display = 'flex';
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
    loginForm.style.display = 'block';
    authHeading.textContent = 'Tekrar Hoş Geldin';
    authSubheading.textContent = 'Hesabına giriş yap ve bugünkü ödevlerini kontrol et.';
    if (prefillEmail) {
        document.getElementById('loginEmail').value = prefillEmail;
        document.getElementById('loginPassword').value = '';
    }
}

tabLogin.addEventListener('click', () => {
    switchToLogin();
    hideAlerts();
});

tabRegister.addEventListener('click', () => {
    hideAllForms();
    if (authTabs) authTabs.style.display = 'flex';
    tabRegister.classList.add('active');
    tabLogin.classList.remove('active');
    registerForm.style.display = 'block';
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
    authHeading.textContent = 'Şifreni mi Unuttun?';
    authSubheading.textContent = 'Kayıtlı e-posta adresine 6 haneli doğrulama kodu göndereceğiz.';
});

document.getElementById('btnBackToLogin1').addEventListener('click', () => {
    switchToLogin();
    hideAlerts();
});

document.getElementById('btnBackToLogin2').addEventListener('click', () => {
    switchToLogin();
    hideAlerts();
});

// 1. Giriş Yap
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlerts();

    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const data = await api.post('/auth/login', { email, password });
        api.setSession(data.token, data.user);
        window.location.href = '/dashboard.html';
    } catch (err) {
        showError(err.message);
    }
});

// 2. Kayıt Ol
registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlerts();

    const full_name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const education_level = document.getElementById('regLevel').value;
    const password = document.getElementById('regPassword').value;
    const kvkkChecked = document.getElementById('regKvkk').checked;

    if (!kvkkChecked) {
        showError('Devam etmek için KVKK Aydınlatma Metni ve kullanım koşullarını onaylamalısın.');
        return;
    }

    try {
        await api.post('/auth/register', {
            full_name,
            email,
            education_level,
            password
        });

        registerForm.reset();
        switchToLogin(email);
        showSuccess('Kayıt başarıyla tamamlandı! Şimdi şifrenle giriş yapabilirsin.');
    } catch (err) {
        showError(err.message);
    }
});

// 3. 6 Haneli Doğrulama Kodu İste
forgotForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlerts();

    const btn = document.getElementById('btnSendCode');
    const email = document.getElementById('forgotEmail').value.trim();

    btn.disabled = true;
    btn.textContent = 'Gönderiliyor...';

    try {
        const data = await api.post('/auth/forgot-password', { email });
        hideAllForms();
        resetForm.style.display = 'block';
        document.getElementById('resetEmailDisplay').value = email;
        authHeading.textContent = 'Doğrulama Kodu';
        authSubheading.textContent = 'E-posta adresine gelen 6 haneli kodu ve yeni şifreni gir.';
        showSuccess(data.message || '6 haneli kod e-posta adresine gönderildi.');
    } catch (err) {
        showError(err.message);
    } finally {
        btn.disabled = false;
        btn.textContent = 'Doğrulama Kodu Gönder';
    }
});

// 4. 6 Haneli Kod ile Şifreyi Güncelle
resetForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlerts();

    const btn = document.getElementById('btnResetPassword');
    const email = document.getElementById('resetEmailDisplay').value.trim();
    const code = document.getElementById('resetCode').value.trim();
    const new_password = document.getElementById('resetNewPassword').value;

    btn.disabled = true;
    btn.textContent = 'Güncelleniyor...';

    try {
        const data = await api.post('/auth/reset-password', { email, code, new_password });
        resetForm.reset();
        switchToLogin(email);
        showSuccess(data.message || 'Şifren başarıyla güncellendi! Şimdi giriş yapabilirsin.');
    } catch (err) {
        showError(err.message);
    } finally {
        btn.disabled = false;
        btn.textContent = 'Şifremi Güncelle';
    }
});