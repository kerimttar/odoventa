if (!api.getToken()) {
    window.location.href = '/index.html';
}

let allCourses = [];
let allAssignments = [];
let allExams = [];
let allGrades = [];
let allSchedules = [];
let allEvents = [];
let calendarViewMode = 'month';
let assignmentViewMode = 'list';
let calCurrentDate = new Date();
let pendingAvatarBase64 = null;
let selectedAvatarColor = '#6366f1';
let activeDetailCourseId = null;
let activeSubtaskAssignmentId = null;
let draggedAssignmentId = null;

// --- TOAST BİLDİRİM SİSTEMİ ---
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast-item ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(8px)';
        el.style.transition = 'all 0.2s ease';
        setTimeout(() => el.remove(), 220);
    }, 3200);
}

// --- MOBİL HAMBURGER MENÜ ---
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const sidebarCollapsible = document.getElementById('sidebarCollapsible');

if (mobileMenuBtn && sidebarCollapsible) {
    mobileMenuBtn.addEventListener('click', () => {
        sidebarCollapsible.classList.toggle('open');
    });
}

// --- KOYU / AÇIK TEMA YÖNETİMİ ---
const themeToggleBtn = document.getElementById('themeToggleBtn');
const topbarThemeBtn = document.getElementById('topbarThemeBtn');

function applySavedTheme() {
    const savedTheme = localStorage.getItem('odoventa_theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
        if (themeToggleBtn) themeToggleBtn.textContent = 'Açık Tema';
    } else {
        document.body.classList.remove('dark-mode');
        if (themeToggleBtn) themeToggleBtn.textContent = 'Koyu Tema';
    }
}

function toggleTheme() {
    const isDark = document.body.classList.toggle('dark-mode');
    localStorage.setItem('odoventa_theme', isDark ? 'dark' : 'light');
    if (themeToggleBtn) themeToggleBtn.textContent = isDark ? 'Açık Tema' : 'Koyu Tema';
}

if (themeToggleBtn) themeToggleBtn.addEventListener('click', toggleTheme);
if (topbarThemeBtn) topbarThemeBtn.addEventListener('click', toggleTheme);
applySavedTheme();

function renderAvatarElement(el, user, overrideUrl, overrideColor) {
    if (!el || !user) return;
    const url = overrideUrl !== undefined ? overrideUrl : user.avatar_url;
    const color = overrideColor || user.avatar_color || '#6366f1';
    if (url) {
        el.innerHTML = `<img src="${url}" alt="Avatar">`;
        el.style.background = 'transparent';
    } else {
        el.textContent = (user.full_name || 'Ö').trim().charAt(0).toUpperCase();
        el.style.background = color;
    }
}

function applyPomodoroPrefsFromUser(user) {
    if (!user) return;
    const f = Number(user.pomo_focus) || 25;
    const s = Number(user.pomo_short) || 5;
    const l = Number(user.pomo_long) || 15;
    const modeBtns = document.querySelectorAll('.pomo-mode-btn');
    if (modeBtns.length >= 3) {
        modeBtns[0].setAttribute('data-mins', f);
        modeBtns[0].setAttribute('onclick', `setPomodoroMode(${f}, 'Odaklanma', this)`);
        modeBtns[0].textContent = `Odak (${f} dk)`;

        modeBtns[1].setAttribute('data-mins', s);
        modeBtns[1].setAttribute('onclick', `setPomodoroMode(${s}, 'Kısa Mola', this)`);
        modeBtns[1].textContent = `Kısa Mola (${s} dk)`;

        modeBtns[2].setAttribute('data-mins', l);
        modeBtns[2].setAttribute('onclick', `setPomodoroMode(${l}, 'Uzun Mola', this)`);
        modeBtns[2].textContent = `Uzun Mola (${l} dk)`;
    }
}

function playPomodoroBeep() {
    const user = api.getUser();
    if (user && user.pomo_sound === false) return;
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.45);
    } catch (e) {}
}

function updateUserUI(user) {
    if (!user) return;
    const nameEl = document.getElementById('sidebarUserName');
    const levelEl = document.getElementById('sidebarUserLevel');
    const avatarEl = document.getElementById('topbarAvatar');
    const dropNameEl = document.getElementById('dropdownUserName');
    const dropEmailEl = document.getElementById('dropdownUserEmail');

    if (nameEl) nameEl.textContent = user.full_name;
    if (levelEl) levelEl.textContent = user.education_level || 'Öğrenci';
    renderAvatarElement(avatarEl, user);
    if (dropNameEl) dropNameEl.textContent = user.full_name;
    if (dropEmailEl) dropEmailEl.textContent = user.email || '';
    applyPomodoroPrefsFromUser(user);
}

updateUserUI(api.getUser());

// --- DİNAMİK KARŞILAMA VE 50 KATEGORİLİ İPUCU ---
const tips = [
    { cat: 'ÖNCELİK', text: 'En zor ödevi ilk sıraya koymak günün geri kalanını çok daha rahat geçirmeni sağlar.' },
    { cat: 'ODAKLANMA', text: '25 dakika odaklanıp 5 dakika mola vererek zihnini yormadan çok daha verimli çalışabilirsin.' },
    { cat: 'MOTİVASYON', text: 'Tamamladığın her ödevin kutucuğunu işaretlemek motivasyonunu artırabilir.' },
    { cat: 'PLANLAMA', text: 'Son teslim tarihini bekleme. Ödevlerini mümkünse teslim gününden en az bir gün önce tamamla.' },
    { cat: 'ODAKLANMA', text: 'Telefonunu çalışma sırasında görüş alanından çıkarmak dikkatinin dağılmasını azaltabilir.' },
    { cat: 'TEKRAR', text: 'Bir konuyu öğrendikten sonra ertesi gün kısa bir tekrar yapmak bilgilerin kalıcılığını destekler.' },
    { cat: 'PLANLAMA', text: 'Güne başlamadan önce tamamlaman gereken en önemli 3 ödevi belirle.' },
    { cat: 'STRATEJİ', text: 'Anlamadığın konuları ertelemek yerine hemen not al ve ilk fırsatta üzerine git.' },
    { cat: 'VERİMLİLİK', text: 'Uzun saatler çalışmak yerine gerçekten odaklandığın süreyi artırmaya çalış.' },
    { cat: 'SINAV', text: 'Yanlış yaptığın soruları bir kenara kaydet. Bir sonraki tekrarında özellikle onlara odaklan.' },
    { cat: 'ÖĞRENME', text: 'Bir konuyu arkadaşına anlatabiliyorsan o konuyu gerçekten anlamaya başlamışsın demektir.' },
    { cat: 'ORTAM', text: 'Çalışma masanı düzenli tutmak dikkat dağıtıcı unsurları azaltmana yardımcı olur.' },
    { cat: 'SINAV', text: 'Sınava son gün çalışmak yerine konuları küçük parçalara bölerek günlere yay.' },
    { cat: 'TEKRAR', text: 'Her çalışma seansının sonunda öğrendiğin 3 önemli bilgiyi not et.' },
    { cat: 'MOTİVASYON', text: 'Motivasyonunun gelmesini bekleme. Sadece 10 dakika çalışarak başlangıç yap.' },
    { cat: 'PLANLAMA', text: 'Haftalık çalışma planını önceden hazırlamak zamanını daha kontrollü kullanmanı sağlar.' },
    { cat: 'ZAMAN', text: 'Bir ödeve başlamadan önce tahmini bitirme süresini belirle ve kendine bir zaman sınırı koy.' },
    { cat: 'ODAKLANMA', text: 'Ders çalışırken bildirimleri kapat. Her dikkat bölünmesi yeniden odaklanmanı zorlaştırabilir.' },
    { cat: 'ÖĞRENME', text: 'Sadece okuyarak öğrenmeye çalışma. Soru çöz, not çıkar ve öğrendiklerini uygula.' },
    { cat: 'MOTİVASYON', text: 'Bir sınavdan düşük not almak başarısız olduğun anlamına gelmez. Eksiklerini keşfetmek için bir fırsattır.' },
    { cat: 'SÜREKLİLİK', text: 'Her gün az da olsa ilerlemek, ara sıra yapılan uzun çalışma seanslarından daha sürdürülebilir olabilir.' },
    { cat: 'PLANLAMA', text: 'Büyük hedeflerini küçük ve ölçülebilir ödevlere böl. Böylece nereden başlayacağını bilirsin.' },
    { cat: 'STRATEJİ', text: 'Ders çalışırken anlamadığın bir noktayı geçiştirme. Küçük eksikler zamanla büyük sorunlara dönüşebilir.' },
    { cat: 'ORTAM', text: 'Çalışmaya başlamadan önce masanda yalnızca ihtiyacın olan materyalleri bulundur.' },
    { cat: 'SINAV', text: 'Deneme sınavlarında yalnızca netlerine değil, yanlışlarının nedenlerine de odaklan.' },
    { cat: 'ZAMAN', text: 'Bir işi 10 dakikada bitirebiliyorsan onu daha sonra yapmak için erteleme.' },
    { cat: 'DÜZEN', text: 'Her ders için ayrı bir not düzeni oluşturmak aradığın bilgilere daha hızlı ulaşmanı sağlar.' },
    { cat: 'SAĞLIK', text: 'Çalışma sırasında kısa yürüyüş molaları vermek zihnini toparlamana yardımcı olabilir.' },
    { cat: 'ÖĞRENME', text: 'Öğrendiğin bilgileri kendi örneklerinle ilişkilendirerek daha kolay hatırlayabilirsin.' },
    { cat: 'MOTİVASYON', text: 'Bugün planına uyamadın diye bütün haftayı çöpe atma. Yarın kaldığın yerden devam et.' },
    { cat: 'SAĞLIK', text: 'Sınavdan önceki gece uykundan ödün vermek yerine yeterince dinlenmeye öncelik ver.' },
    { cat: 'STRATEJİ', text: 'Zorlandığın derslere daha fazla zaman ayır. Her derse eşit süre ayırmak her zaman doğru strateji değildir.' },
    { cat: 'SAĞLIK', text: 'Ders çalışırken su içmeyi ihmal etme ve uzun süre aynı pozisyonda kalmamaya dikkat et.' },
    { cat: 'ALIŞKANLIK', text: 'Çalışma hedefini tamamladığında kendine küçük bir ödül ver. Bu alışkanlığını sürdürmene yardımcı olur.' },
    { cat: 'SINAV', text: 'Çıkmış soruları çözerek sınavlarda karşılaşabileceğin soru tarzlarını tanımaya çalış.' },
    { cat: 'TEKRAR', text: 'Bir konuyu tekrar ederken önce hatırlamaya çalış, ardından notlarından kontrol et.' },
    { cat: 'VERİMLİLİK', text: 'Günün en verimli olduğun saatlerini keşfet ve zor derslerini mümkünse o saatlere yerleştir.' },
    { cat: 'ODAKLANMA', text: 'Aynı anda birden fazla işle uğraşmak yerine tek bir ödeve tamamen odaklan.' },
    { cat: 'MOTİVASYON', text: 'Eksiklerini görmekten korkma. Gelişimin nereden başlaması gerektiğini sana onlar gösterir.' },
    { cat: 'PLANLAMA', text: 'Bir projeye başlamadan önce yapılacak işleri küçük adımlara ayır ve sırayla tamamla.' },
    { cat: 'DEĞERLENDİRME', text: 'Her hafta kendine kısa bir değerlendirme yap: Neleri tamamladın, neleri erteledin ve neden?' },
    { cat: 'TEKRAR', text: 'Uzun bir konuyu çalışırken kendi kelimelerinle kısa özetler çıkarmak tekrar sürecini kolaylaştırır.' },
    { cat: 'MOTİVASYON', text: 'Başarını başkalarının sonuçlarıyla değil, kendi önceki performansınla karşılaştır.' },
    { cat: 'ORTAM', text: 'Çalışma ortamında yeterli ışık ve rahat bir oturma düzeni olmasına dikkat et.' },
    { cat: 'DÜZEN', text: 'Teslim tarihlerini yalnızca aklında tutma, mutlaka takvimine veya ödev listene ekle.' },
    { cat: 'ÖĞRENME', text: 'Bir derste zorlanıyorsan farklı bir kaynak veya anlatım yöntemi denemekten çekinme.' },
    { cat: 'SAĞLIK', text: 'Her boş dakikayı ders çalışarak geçirmek zorunda değilsin. Dinlenmek de verimli bir planın parçasıdır.' },
    { cat: 'TEKRAR', text: 'Bugün öğrendiğin bir bilgiyi birkaç gün sonra yeniden hatırlamaya çalış. Aralıklı tekrar öğrenmeyi destekler.' },
    { cat: 'SÜREKLİLİK', text: 'Küçük ilerlemeleri küçümseme. Büyük başarılar çoğu zaman düzenli atılan küçük adımlarla oluşur.' },
    { cat: 'STRATEJİ', text: 'Zor bir konuyu anlamakta zorlanıyorsan problemi en küçük parçasına bölerek tekrar incele.' }
];

let tipIndex = Math.floor(Math.random() * tips.length);

function renderCurrentTip() {
    const tip = tips[tipIndex];
    const tipEl = document.getElementById('dailyMotivationText');
    const catEl = document.getElementById('dailyTipCategory');
    const countEl = document.getElementById('dailyTipCounter');
    if (tipEl) tipEl.textContent = tip.text;
    if (catEl) catEl.textContent = tip.cat;
    if (countEl) countEl.textContent = `${tipIndex + 1}/${tips.length}`;
}

function updateWelcomeBanner() {
    const user = api.getUser();
    const now = new Date();
    const hour = now.getHours();
    let greeting = 'İyi geceler';
    if (hour >= 6 && hour < 12) greeting = 'Günaydın';
    else if (hour >= 12 && hour < 18) greeting = 'İyi günler';
    else if (hour >= 18 && hour < 23) greeting = 'İyi akşamlar';

    const firstName = user ? user.full_name.split(' ')[0] : 'Öğrenci';
    const greetEl = document.getElementById('welcomeGreeting');
    if (greetEl) greetEl.textContent = `${greeting}, ${firstName}!`;

    const dateEl = document.getElementById('topbarDate');
    if (dateEl) {
        dateEl.textContent = now.toLocaleDateString('tr-TR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
    }
}

document.getElementById('prevTipBtn')?.addEventListener('click', () => {
    tipIndex = (tipIndex - 1 + tips.length) % tips.length;
    renderCurrentTip();
});
document.getElementById('nextTipBtn')?.addEventListener('click', () => {
    tipIndex = (tipIndex + 1) % tips.length;
    renderCurrentTip();
});
setInterval(() => {
    tipIndex = (tipIndex + 1) % tips.length;
    renderCurrentTip();
}, 15000);

renderCurrentTip();
updateWelcomeBanner();

function handleLogout() {
    api.clearSession();
    window.location.href = '/index.html';
}
document.getElementById('logoutBtn')?.addEventListener('click', handleLogout);
document.getElementById('dropdownLogoutBtn')?.addEventListener('click', handleLogout);

// --- TOPBAR AÇILIR MENÜLER ---
const notifToggleBtn = document.getElementById('notifToggleBtn');
const notifDropdown = document.getElementById('notifDropdown');
const profileMenuBtn = document.getElementById('profileMenuBtn');
const profileDropdown = document.getElementById('profileDropdown');
const globalSearchInput = document.getElementById('globalSearchInput');
const globalSearchResults = document.getElementById('globalSearchResults');

function closeAllTopbarDropdowns() {
    notifDropdown?.classList.remove('open');
    profileDropdown?.classList.remove('open');
    globalSearchResults?.classList.remove('open');
}

notifToggleBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = notifDropdown.classList.contains('open');
    closeAllTopbarDropdowns();
    if (!isOpen) notifDropdown.classList.add('open');
});

profileMenuBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = profileDropdown.classList.contains('open');
    closeAllTopbarDropdowns();
    if (!isOpen) profileDropdown.classList.add('open');
});

document.addEventListener('click', (e) => {
    if (!e.target.closest('.topbar-dropdown-wrap') && !e.target.closest('.topbar-search-wrap')) {
        closeAllTopbarDropdowns();
    }
});

globalSearchInput?.addEventListener('input', () => {
    const q = globalSearchInput.value.trim().toLowerCase();
    if (!q) {
        globalSearchResults.classList.remove('open');
        globalSearchResults.innerHTML = '';
        return;
    }

    const items = [];
    allCourses.filter(c => (c.course_name || '').toLowerCase().includes(q) || (c.course_code || '').toLowerCase().includes(q))
        .slice(0, 3)
        .forEach(c => items.push({ type: 'Ders', title: c.course_code ? `${c.course_code} - ${c.course_name}` : c.course_name, view: 'courses' }));

    allAssignments.filter(a => (a.title || '').toLowerCase().includes(q) || (a.course_name || '').toLowerCase().includes(q))
        .slice(0, 4)
        .forEach(a => items.push({ type: 'Ödev', title: `${a.title} (${a.course_name})`, view: 'assignments' }));

    allExams.filter(ex => (ex.exam_type || '').toLowerCase().includes(q) || (ex.course_name || '').toLowerCase().includes(q))
        .slice(0, 3)
        .forEach(ex => items.push({ type: 'Sınav', title: `${ex.exam_type} - ${ex.course_name}`, view: 'exams' }));

    if (items.length === 0) {
        globalSearchResults.innerHTML = `<div class="empty-state" style="padding:14px;">Sonuç bulunamadı.</div>`;
    } else {
        globalSearchResults.innerHTML = items.map(it => `
            <button type="button" class="dropdown-item" onclick="switchView('${it.view}'); closeAllTopbarDropdowns(); document.getElementById('globalSearchInput').value='';">
                <strong>${escapeHtml(it.title)}</strong>
                <span style="font-size:0.74rem; color:var(--text-muted);">${it.type}</span>
            </button>
        `).join('');
    }
    globalSearchResults.classList.add('open');
});

function updateNotifications(assignments, exams) {
    const listEl = document.getElementById('notifList');
    const badgeEl = document.getElementById('notifBadge');
    if (!listEl || !badgeEl) return;

    const now = new Date();
    const alerts = [];

    assignments.forEach(a => {
        if (a.is_completed) return;
        const due = new Date(a.due_date);
        const diffDays = getDayDiff(due, now);
        if (due < now) alerts.push({ title: `Gecikmiş: ${a.title}`, meta: a.course_name, view: 'assignments', urgent: true });
        else if (diffDays === 0) alerts.push({ title: `Bugün Teslim: ${a.title}`, meta: a.course_name, view: 'assignments', urgent: true });
        else if (diffDays === 1) alerts.push({ title: `Yarın Teslim: ${a.title}`, meta: a.course_name, view: 'assignments', urgent: false });
    });

    exams.forEach(ex => {
        const d = new Date(ex.exam_date);
        const diffDays = getDayDiff(d, now);
        if (d >= now && diffDays <= 3) {
            const label = diffDays === 0 ? 'Bugün!' : `${diffDays} gün kaldı`;
            alerts.push({ title: `Sınav (${label}): ${ex.exam_type}`, meta: ex.course_name, view: 'exams', urgent: diffDays <= 1 });
        }
    });

    if (alerts.length === 0) {
        badgeEl.style.display = 'none';
        listEl.innerHTML = `<div class="empty-state" style="padding:16px;">Harika! Acil bildirim yok.</div>`;
        return;
    }

    badgeEl.style.display = 'inline-flex';
    badgeEl.textContent = alerts.length > 9 ? '9+' : String(alerts.length);
    listEl.innerHTML = alerts.slice(0, 8).map(al => `
        <div class="notif-item" onclick="switchView('${al.view}'); closeAllTopbarDropdowns();">
            <strong style="color:${al.urgent ? 'var(--danger)' : 'var(--text-main)'};">${escapeHtml(al.title)}</strong>
            <span>${escapeHtml(al.meta)}</span>
        </div>
    `).join('');
}

// --- SEKME GEÇİŞLERİ ---
function switchView(targetView) {
    document.querySelectorAll('.nav-item').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-view') === targetView);
    });
    document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
    const targetSection = document.getElementById(`view-${targetView}`);
    if (targetSection) targetSection.classList.add('active');
    if (sidebarCollapsible) sidebarCollapsible.classList.remove('open');

    if (targetView === 'dashboard') loadDashboard();
    if (targetView === 'courses') loadCourses();
    if (targetView === 'assignments') loadAssignments();
    if (targetView === 'exams') loadExams();
    if (targetView === 'grades') loadGrades();
    if (targetView === 'schedule') loadSchedule();
    if (targetView === 'study') loadStudySessions();
    if (targetView === 'calendar') loadCalendar();
    if (targetView === 'goals') loadGoals();
    if (targetView === 'analytics') {
        loadAnalytics();
        loadInsights();
    }
    if (targetView === 'profile') loadProfileView();
}

document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.getAttribute('data-view')));
});

// --- DERS BAZLI HIZLI GEÇİŞ ---
function goToCourseAssignments(courseId) {
    switchView('assignments');
    setTimeout(() => {
        const sel = document.getElementById('filterCourse');
        if (sel) {
            sel.value = String(courseId);
            loadAssignments();
        }
    }, 80);
}

// --- MODAL YARDIMCILARI ---
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove('open');
}

document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('open');
    });
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
        closeAllTopbarDropdowns();
    }
});

function toDatetimeLocalInput(dateStr) {
    return dateStr ? dateStr.slice(0, 16) : '';
}

function getDayDiff(targetDate, now = new Date()) {
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const targetStart = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
    return Math.round((targetStart - todayStart) / (1000 * 60 * 60 * 24));
}

function getDueBadgeHtml(dueDateStr, isCompleted) {
    if (isCompleted) return '';
    const now = new Date();
    const due = new Date(dueDateStr);
    const diff = getDayDiff(due, now);
    if (due < now) return `<span class="urgent-pill">Gecikti</span>`;
    if (diff === 0) return `<span class="urgent-pill">Bugün</span>`;
    if (diff === 1) return `<span class="soon-pill">Yarın</span>`;
    if (diff <= 7) return `<span class="soon-pill">${diff} gün kaldı</span>`;
    return '';
}

function getStatusBadge(item) {
    const st = item.is_completed ? 'completed' : (item.status || 'pending');
    const map = {
        pending: 'Bekliyor',
        in_progress: 'Devam Ediyor',
        completed: 'Tamamlandı'
    };
    return `<span class="status-badge status-${st}">${map[st] || 'Bekliyor'}</span>`;
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleString('tr-TR', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC'
    });
}

function formatShortDate(dateStr) {
    return new Date(dateStr).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
}

function isUniversityUser() {
    const user = api.getUser();
    if (!user) return false;
    if (user.is_university === true) return true;
    const lvl = (user.education_level || '').toString().toLowerCase();
    return lvl.includes('uni') || lvl.includes('üni');
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function getPriorityBadge(priority) {
    const map = {
        low: { text: 'Düşük', cls: 'badge-priority-low' },
        medium: { text: 'Orta', cls: 'badge-priority-medium' },
        high: { text: 'Yüksek', cls: 'badge-priority-high' }
    };
    const item = map[priority] || map.medium;
    return `<span class="badge ${item.cls}">${item.text}</span>`;
}

function getExamCountdownText(examDateStr, now = new Date()) {
    const examDate = new Date(examDateStr);
    if (examDate < now) return 'Tamamlandı';
    const diffDays = getDayDiff(examDate, now);
    return diffDays > 0 ? `${diffDays} gün kaldı` : 'Bugün!';
}

function computeOverall100Average(grades) {
    if (!grades || grades.length === 0) return { avg: null, isWeighted: false };
    const byCourse = {};
    grades.forEach(g => {
        if (!byCourse[g.course_id]) {
            byCourse[g.course_id] = { wSum: 0, wTotal: 0, ects: g.ects ? Number(g.ects) : 0 };
        }
        byCourse[g.course_id].wSum += Number(g.score) * Number(g.weight);
        byCourse[g.course_id].wTotal += Number(g.weight);
    });

    const coursesArr = Object.values(byCourse)
        .filter(c => c.wTotal > 0)
        .map(c => ({ avg: c.wSum / c.wTotal, ects: c.ects }));

    if (coursesArr.length === 0) return { avg: null, isWeighted: false };

    const totalEcts = coursesArr.reduce((acc, c) => acc + (c.ects > 0 ? c.ects : 0), 0);
    if (totalEcts > 0) {
        const weighted = coursesArr.reduce((acc, c) => acc + (c.ects > 0 ? c.avg * c.ects : 0), 0) / totalEcts;
        return { avg: weighted, isWeighted: true };
    }
    const plain = coursesArr.reduce((acc, c) => acc + c.avg, 0) / coursesArr.length;
    return { avg: plain, isWeighted: false };
}

function renderAssignmentCard(item, showActions = true) {
    const isOverdue = !item.is_completed && new Date(item.due_date) < new Date();
    const courseLabel = item.course_code ? `${item.course_code} - ${item.course_name}` : item.course_name;

    return `
        <div class="assignment-item ${item.is_completed ? 'completed' : ''}">
            <div class="assignment-left">
                <input type="checkbox" class="assignment-checkbox"
                    ${item.is_completed ? 'checked' : ''}
                    onchange="toggleAssignment(${item.id})">
                <div>
                    <div class="assignment-title">${escapeHtml(item.title)}</div>
                    ${item.description ? `<div class="assignment-desc">${escapeHtml(item.description)}</div>` : ''}
                    <div class="badges-row">
                        <span class="badge" style="background: ${item.course_color}25; color: ${item.course_color};">
                            ${escapeHtml(courseLabel)}
                        </span>
                        ${getStatusBadge(item)}
                        ${getPriorityBadge(item.priority)}
                        ${getDueBadgeHtml(item.due_date, item.is_completed)}
                        ${item.start_date ? `<span class="due-text">Başlangıç: ${formatShortDate(item.start_date)}</span>` : ''}
                        <span class="due-text ${isOverdue ? 'overdue' : ''}">
                            ${isOverdue ? 'Gecikti: ' : 'Son Teslim: '}${formatDate(item.due_date)}
                        </span>
                    </div>
                </div>
            </div>
            ${showActions ? `
                <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                    <button class="btn btn-outline btn-sm" onclick="openSubtaskModal(${item.id}, '${escapeHtml(item.title).replace(/'/g, "\\'")}')">Alt Görevler</button>
                    <button class="btn btn-outline btn-sm" onclick="editAssignment(${item.id})">Düzenle</button>
                    <button class="btn btn-danger-ghost btn-sm" onclick="deleteAssignment(${item.id})">Sil</button>
                </div>
            ` : ''}
        </div>
    `;
}

// --- 1. DASHBOARD ---
async function loadDashboard() {
    try {
        const [data, exams, schedules, courses, assignments, grades, studyData] = await Promise.all([
            api.get('/dashboard'),
            api.get('/exams'),
            api.get('/schedules'),
            api.get('/courses'),
            api.get('/assignments'),
            api.get('/grades'),
            api.get('/study')
        ]);

        allCourses = courses;
        allSchedules = schedules;
        allExams = exams;
        allAssignments = assignments;
        allGrades = grades;

        const now = new Date();
        const upcoming7 = assignments
            .filter(a => !a.is_completed && getDayDiff(new Date(a.due_date), now) >= 0 && getDayDiff(new Date(a.due_date), now) <= 7)
            .sort((a, b) => new Date(a.due_date) - new Date(b.due_date));

        const overallInfo = computeOverall100Average(grades);
        document.getElementById('statTotalCourses').textContent = data.stats.totalCourses;
        document.getElementById('statPending').textContent = data.stats.pendingAssignments;
        document.getElementById('statCompleted').textContent = data.stats.completedAssignments;
        document.getElementById('statOverdue').textContent = data.stats.overdueAssignments;
        const up7El = document.getElementById('statUpcoming7');
        if (up7El) up7El.textContent = upcoming7.length;
        const avgEl = document.getElementById('statGeneralAvg');
        if (avgEl) avgEl.textContent = overallInfo.avg !== null ? overallInfo.avg.toFixed(1) : '—';

        updateNotifications(assignments, exams);
        checkAndSendBrowserNotifications(assignments, exams);

        const alertBox = document.getElementById('dashAbsenceAlerts');
        if (alertBox) {
            if (isUniversityUser()) {
                const alerts = courses.filter(c => {
                    if (c.max_absences === null || c.max_absences === undefined || c.max_absences === '') return false;
                    return Number(c.total_absences || 0) >= Number(c.max_absences) - 1 && Number(c.total_absences || 0) > 0;
                });
                if (alerts.length > 0) {
                    alertBox.style.display = 'flex';
                    alertBox.style.flexDirection = 'column';
                    alertBox.style.gap = '8px';
                    alertBox.innerHTML = alerts.map(c => {
                        const used = Number(c.total_absences || 0);
                        const max = Number(c.max_absences);
                        const isDanger = used >= max;
                        const bg = isDanger ? 'rgba(239, 68, 68, 0.14)' : 'rgba(245, 158, 11, 0.14)';
                        const border = isDanger ? 'rgba(239, 68, 68, 0.45)' : 'rgba(245, 158, 11, 0.45)';
                        const color = isDanger ? 'var(--danger)' : '#d97706';
                        const msg = isDanger ? `Devamsızlık sınırına ulaştın/aştın! (${used} / ${max})` : `Devamsızlık sınırına sadece 1 hakkın kaldı! (${used} / ${max})`;
                        return `<div style="background:${bg}; border:1px solid ${border}; color:${color}; padding:10px 14px; border-radius:10px; font-size:0.88rem; font-weight:600; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                            <span><strong>${escapeHtml(c.course_name)}:</strong> ${msg}</span>
                            <button type="button" class="btn btn-outline btn-sm" style="padding:2px 8px; font-size:0.75rem;" onclick="switchView('courses')">Derslere Git</button>
                        </div>`;
                    }).join('');
                } else {
                    alertBox.style.display = 'none';
                    alertBox.innerHTML = '';
                }
            } else {
                alertBox.style.display = 'none';
            }
        }

        const todayTasksEl = document.getElementById('dashTodayTasksList');
        if (todayTasksEl) {
            const todayTasks = assignments.filter(a => getDayDiff(new Date(a.due_date), now) === 0);
            todayTasksEl.innerHTML = todayTasks.length === 0
                ? `<div class="empty-state">Bugün teslim edilmesi gereken ödev yok.</div>`
                : todayTasks.map(item => renderAssignmentCard(item, true)).join('');
        }

        const upcomingEl = document.getElementById('dashUpcomingList');
        if (upcomingEl) {
            upcomingEl.innerHTML = upcoming7.length === 0
                ? `<div class="empty-state">Önümüzdeki 7 gün içinde teslim yok.</div>`
                : upcoming7.slice(0, 6).map(item => renderAssignmentCard(item, false)).join('');
        }

        const weeklyBadge = document.getElementById('weeklyStudyBadge');
        if (weeklyBadge) weeklyBadge.textContent = `${studyData.summary.week_minutes || 0} dk`;

        const weeklyBox = document.getElementById('weeklySummaryBox');
        if (weeklyBox) {
            const dayLabels = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
            const days = [];
            for (let i = 6; i >= 0; i--) {
                const d = new Date(now);
                d.setDate(now.getDate() - i);
                days.push({ key: d.toISOString().split('T')[0], label: dayLabels[d.getDay()], minutes: 0 });
            }
            (studyData.sessions || []).forEach(s => {
                const found = days.find(d => d.key === new Date(s.study_date).toISOString().split('T')[0]);
                if (found) found.minutes += Number(s.duration_minutes || 0);
            });
            const maxMins = Math.max(30, ...days.map(d => d.minutes));
            const totalTasks = data.stats.pendingAssignments + data.stats.completedAssignments;
            const completedPct = totalTasks > 0 ? Math.round((data.stats.completedAssignments / totalTasks) * 100) : 0;

            weeklyBox.innerHTML = `
                <div style="display:flex; justify-content:space-between; font-size:0.82rem; color:var(--text-muted); margin-bottom:4px;">
                    <span>Ödev Tamamlama: <strong style="color:var(--text-main);">${data.stats.completedAssignments} / ${totalTasks}</strong></span>
                    <strong style="color:var(--accent-emerald);">%${completedPct}</strong>
                </div>
                <div class="progress-track" style="margin-bottom:12px;">
                    <div class="progress-fill" style="width:${completedPct}%; background:linear-gradient(90deg, #10b981, #06b6d4);"></div>
                </div>
                <div class="weekly-bars-grid">
                    ${days.map(d => `
                        <div class="weekly-bar-col" title="${d.minutes} dk">
                            <span class="weekly-bar-val">${d.minutes > 0 ? d.minutes : ''}</span>
                            <div class="weekly-bar-fill" style="height:${Math.max(5, Math.round((d.minutes / maxMins) * 100))}%;"></div>
                            <span class="weekly-bar-label">${d.label}</span>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        const todayScheduleEl = document.getElementById('dashTodayScheduleList');
        if (todayScheduleEl) {
            const dbDay = now.getDay() === 0 ? 7 : now.getDay();
            const todaySlots = schedules.filter(s => Number(s.day_of_week) === dbDay).sort((a, b) => a.start_time.localeCompare(b.start_time));
            todayScheduleEl.innerHTML = todaySlots.length === 0
                ? `<div class="empty-state">Bugün programında ders yok, keyfine bak veya çalışma seansı başlat!</div>`
                : todaySlots.map(slot => `
                    <div class="assignment-item" style="border-left: 4px solid ${slot.course_color};">
                        <div class="assignment-left"><div>
                            <div class="assignment-title">${escapeHtml(slot.course_name)}</div>
                            <div class="badges-row">
                                <span class="badge" style="background: ${slot.course_color}25; color: ${slot.course_color};">${slot.start_time.slice(0, 5)} - ${slot.end_time.slice(0, 5)}</span>
                                ${slot.classroom ? `<span class="due-text">${escapeHtml(slot.classroom)}</span>` : ''}
                            </div>
                        </div></div>
                    </div>
                `).join('');
        }

        const upcomingExams = exams.filter(ex => new Date(ex.exam_date) >= now).slice(0, 4);
        const dashExamsEl = document.getElementById('dashExamsList');
        if (dashExamsEl) {
            dashExamsEl.innerHTML = upcomingExams.length === 0
                ? `<div class="empty-state">Yaklaşan sınav bulunmuyor.</div>`
                : upcomingExams.map(ex => `
                    <div class="assignment-item">
                        <div class="assignment-left"><div>
                            <div class="assignment-title">${escapeHtml(ex.exam_type)} — ${escapeHtml(ex.course_code ? `${ex.course_code} - ${ex.course_name}` : ex.course_name)}</div>
                            <div class="badges-row">
                                <span class="badge" style="background: ${ex.course_color}25; color: ${ex.course_color};">${formatDate(ex.exam_date)}</span>
                                <span class="countdown-pill">${getExamCountdownText(ex.exam_date, now)}</span>
                            </div>
                        </div></div>
                    </div>
                `).join('');
        }

        renderList('dashOverdueList', data.overdue, 'Gecikmiş ödev yok, harika!');
    } catch (err) {
        console.error(err);
    }
}

function renderList(containerId, items, emptyMessage) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = (!items || items.length === 0)
        ? `<div class="empty-state">${emptyMessage}</div>`
        : items.map(item => renderAssignmentCard(item, false)).join('');
}

// --- 2. DERSLER ---
async function loadCourses() {
    try {
        allCourses = await api.get('/courses');
        updateCourseSelects();

        const grid = document.getElementById('coursesGrid');
        if (allCourses.length === 0) {
            grid.innerHTML = `<div class="empty-state" style="grid-column: 1/-1;">Henüz ders eklemedin. Sağ üstten ilk dersini ekleyerek başla!</div>`;
            return;
        }

        const showAbsence = isUniversityUser();
        grid.innerHTML = allCourses.map(c => {
            let absenceHtml = '';
            if (showAbsence) {
                const used = Number(c.total_absences || 0);
                const hasLimit = c.max_absences !== null && c.max_absences !== undefined && c.max_absences !== '';
                const max = hasLimit ? Number(c.max_absences) : null;
                const dates = Array.isArray(c.absences) ? c.absences : [];
                let statusColor = 'var(--text-muted)';
                let statusText = 'Sınır belirtilmedi';
                if (hasLimit && max >= 0) {
                    statusText = `${used} / ${max}`;
                    statusColor = used >= max ? 'var(--danger)' : (used === max - 1 ? '#f59e0b' : 'var(--accent-emerald)');
                }
                const datesHtml = dates.length > 0
                    ? `<div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:8px;">
                        ${dates.map(ab => `<span class="badge" style="background: rgba(239,68,68,0.12); color: var(--danger); display:inline-flex; align-items:center; gap:4px;" title="${escapeHtml(ab.notes || '')}">
                            ${formatShortDate(ab.absence_date)}
                            <button type="button" onclick="deleteAbsence(${ab.id})" style="border:none; background:none; color:inherit; cursor:pointer; font-weight:700; padding:0 2px;">&times;</button>
                        </span>`).join('')}
                       </div>`
                    : `<div style="font-size:0.78rem; color:var(--text-muted); margin-top:6px;">Devamsızlık kaydı yok</div>`;

                absenceHtml = `
                    <div style="margin-top:12px; padding-top:10px; border-top:1px solid rgba(148,163,184,0.2);">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                            <div style="font-size:0.84rem; font-weight:600;">
                                Devamsızlık: <span style="color:${statusColor};">${hasLimit ? statusText : used}</span>
                            </div>
                            <button type="button" class="btn btn-outline btn-sm" style="padding:2px 8px; font-size:0.75rem;" onclick="openAbsenceModal(${c.id})">+ Ekle</button>
                        </div>
                        ${datesHtml}
                    </div>
                `;
            }

            return `
                <div class="course-card" style="border-top-color: ${c.color};">
                    <div>
                        ${c.course_code ? `<span class="course-code-badge">${escapeHtml(c.course_code)}</span>` : ''}
                        <h3 class="course-title">${escapeHtml(c.course_name)}</h3>
                        <div class="course-extra-meta">
                            ${c.instructor ? `<span class="course-meta-pill">${escapeHtml(c.instructor)}</span>` : ''}
                            ${c.ects !== null && c.ects !== undefined && c.ects !== '' ? `<span class="course-meta-pill">${Number(c.ects)} Kredi/AKTS</span>` : ''}
                        </div>
                        <div class="course-meta">Toplam ${c.total_assignments} ödev • ${c.pending_assignments} bekliyor</div>
                        <div class="course-quick-links">
                            <button type="button" class="btn btn-primary btn-sm" onclick="openCourseDetailModal(${c.id}, '${escapeHtml(c.course_name).replace(/'/g, "\\'")}')">Detay &amp; Konular</button>
                            <button type="button" class="btn btn-outline btn-sm" onclick="goToCourseAssignments(${c.id})">Ödevleri Gör</button>
                            <button type="button" class="btn btn-outline btn-sm" onclick="switchView('grades')">Notlar</button>
                        </div>
                        ${absenceHtml}
                    </div>
                    <div class="course-actions">
                        <button class="btn btn-outline btn-sm" onclick="editCourse(${c.id})">Düzenle</button>
                        <button class="btn btn-danger-ghost btn-sm" onclick="deleteCourse(${c.id})">Sil</button>
                    </div>
                </div>
            `;
        }).join('');
    } catch (err) {
        console.error(err);
    }
}

// --- DERS DETAY MODALI (KONULAR + KAYNAKLAR/NOTLAR) ---
function openCourseDetailModal(courseId, courseName) {
    activeDetailCourseId = courseId;
    document.getElementById('courseDetailTitle').textContent = `${courseName} — Müfredat & Kaynaklar`;
    switchCourseDetailTab('topics');
    document.getElementById('courseDetailModal').classList.add('open');
    loadCourseTopics(courseId);
    loadCourseResources(courseId);
}

function switchCourseDetailTab(tab) {
    const isTopics = tab === 'topics';
    document.getElementById('tabTopicsBtn')?.classList.toggle('active', isTopics);
    document.getElementById('tabResourcesBtn')?.classList.toggle('active', !isTopics);
    document.getElementById('courseDetailTopicsPane')?.classList.toggle('active', isTopics);
    document.getElementById('courseDetailResourcesPane')?.classList.toggle('active', !isTopics);
}

async function loadCourseTopics(courseId) {
    const listEl = document.getElementById('courseTopicsList');
    if (!listEl) return;
    try {
        const topics = await api.get(`/course-details/${courseId}/topics`);
        if (!topics || topics.length === 0) {
            listEl.innerHTML = `<div class="empty-state">Henüz haftalık konu eklenmedi.</div>`;
            return;
        }
        listEl.innerHTML = topics.map(t => `
            <div class="detail-row">
                <div style="display:flex; align-items:center; gap:10px; flex:1; min-width:180px;">
                    <span class="week-pill">${Number(t.week_no)}. Hafta</span>
                    <span class="detail-row-title ${t.status === 'done' ? 'done' : ''}">${escapeHtml(t.title)}</span>
                </div>
                <div style="display:flex; align-items:center; gap:6px;">
                    <select class="topic-status-select status-${t.status}" onchange="updateTopicStatus(${t.id}, this.value)">
                        <option value="pending" ${t.status === 'pending' ? 'selected' : ''}>Bekliyor</option>
                        <option value="studied" ${t.status === 'studied' ? 'selected' : ''}>Çalışıldı</option>
                        <option value="reviewed" ${t.status === 'reviewed' ? 'selected' : ''}>Tekrar Edildi</option>
                        <option value="done" ${t.status === 'done' ? 'selected' : ''}>Tamam</option>
                    </select>
                    <button type="button" class="btn btn-danger-ghost btn-sm" style="padding:2px 8px;" onclick="deleteCourseTopic(${t.id})">&times;</button>
                </div>
            </div>
        `).join('');
    } catch (err) {
        listEl.innerHTML = `<div class="empty-state">Konular yüklenemedi.</div>`;
    }
}

document.getElementById('topicForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeDetailCourseId) return;
    const weekInput = document.getElementById('topicWeekInput');
    const titleInput = document.getElementById('topicTitleInput');
    try {
        await api.post(`/course-details/${activeDetailCourseId}/topics`, {
            week_no: Number(weekInput.value) || 1,
            title: titleInput.value.trim()
        });
        titleInput.value = '';
        weekInput.value = String((Number(weekInput.value) || 1) + 1);
        showToast('Konu eklendi.');
        loadCourseTopics(activeDetailCourseId);
    } catch (err) {
        alert(err.message);
    }
});

async function updateTopicStatus(topicId, status) {
    try {
        await api.patch(`/course-details/topics/${topicId}/status`, { status });
        loadCourseTopics(activeDetailCourseId);
    } catch (err) {
        alert(err.message);
    }
}

async function deleteCourseTopic(topicId) {
    try {
        await api.delete(`/course-details/topics/${topicId}`);
        loadCourseTopics(activeDetailCourseId);
    } catch (err) {
        alert(err.message);
    }
}

async function loadCourseResources(courseId) {
    const listEl = document.getElementById('courseResourcesList');
    if (!listEl) return;
    try {
        const resources = await api.get(`/course-details/${courseId}/resources`);
        if (!resources || resources.length === 0) {
            listEl.innerHTML = `<div class="empty-state">Henüz hızlı not veya kaynak linki eklenmedi.</div>`;
            return;
        }
        listEl.innerHTML = resources.map(r => {
            const isLink = r.resource_type === 'link';
            const safeUrl = /^https?:\/\//i.test(r.content) ? r.content : `https://${r.content}`;
            return `
                <div class="detail-row">
                    <div style="flex:1; min-width:180px;">
                        <div style="display:flex; align-items:center; gap:8px; margin-bottom:2px;">
                            <span class="badge" style="background:${isLink ? 'rgba(6,182,212,0.14)' : 'rgba(99,102,241,0.14)'}; color:${isLink ? '#0891b2' : 'var(--primary)'};">
                                ${isLink ? 'Link' : 'Not'}
                            </span>
                            <strong>${escapeHtml(r.title)}</strong>
                        </div>
                        ${isLink
                            ? `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="resource-link">${escapeHtml(r.content)}</a>`
                            : `<div style="font-size:0.84rem; color:var(--text-muted);">${escapeHtml(r.content)}</div>`
                        }
                    </div>
                    <button type="button" class="btn btn-danger-ghost btn-sm" style="padding:2px 8px;" onclick="deleteCourseResource(${r.id})">&times;</button>
                </div>
            `;
        }).join('');
    } catch (err) {
        listEl.innerHTML = `<div class="empty-state">Kaynaklar yüklenemedi.</div>`;
    }
}

document.getElementById('resourceForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeDetailCourseId) return;
    try {
        await api.post(`/course-details/${activeDetailCourseId}/resources`, {
            resource_type: document.getElementById('resourceTypeInput').value,
            title: document.getElementById('resourceTitleInput').value.trim(),
            content: document.getElementById('resourceContentInput').value.trim()
        });
        document.getElementById('resourceTitleInput').value = '';
        document.getElementById('resourceContentInput').value = '';
        showToast('Kaynak eklendi.');
        loadCourseResources(activeDetailCourseId);
    } catch (err) {
        alert(err.message);
    }
});

async function deleteCourseResource(resourceId) {
    try {
        await api.delete(`/course-details/resources/${resourceId}`);
        loadCourseResources(activeDetailCourseId);
    } catch (err) {
        alert(err.message);
    }
}

// --- ÖDEV ALT GÖREVLERİ (SUBTASKS) ---
function openSubtaskModal(assignmentId, title) {
    activeSubtaskAssignmentId = assignmentId;
    document.getElementById('subtaskModalTitle').textContent = `Alt Görevler — ${title}`;
    document.getElementById('subtaskTitleInput').value = '';
    document.getElementById('subtaskModal').classList.add('open');
    loadSubtasks(assignmentId);
}

async function loadSubtasks(assignmentId) {
    const listEl = document.getElementById('subtasksList');
    const textEl = document.getElementById('subtaskProgressText');
    const pctEl = document.getElementById('subtaskProgressPct');
    const fillEl = document.getElementById('subtaskProgressFill');
    if (!listEl) return;

    try {
        const items = await api.get(`/subtasks/${assignmentId}`);
        const total = items.length;
        const done = items.filter(i => i.is_completed).length;
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;

        if (textEl) textEl.textContent = `${done} / ${total} tamamlandı`;
        if (pctEl) pctEl.textContent = `%${pct}`;
        if (fillEl) fillEl.style.width = `${pct}%`;

        if (total === 0) {
            listEl.innerHTML = `<div class="empty-state">Bu ödevi küçük parçalara bölmek için yukarıdan alt görev ekle.</div>`;
            return;
        }
        listEl.innerHTML = items.map(s => `
            <div class="detail-row">
                <label style="display:flex; align-items:center; gap:10px; flex:1; cursor:pointer;">
                    <input type="checkbox" class="assignment-checkbox" ${s.is_completed ? 'checked' : ''} onchange="toggleSubtask(${s.id})">
                    <span class="detail-row-title ${s.is_completed ? 'done' : ''}">${escapeHtml(s.title)}</span>
                </label>
                <button type="button" class="btn btn-danger-ghost btn-sm" style="padding:2px 8px;" onclick="deleteSubtask(${s.id})">&times;</button>
            </div>
        `).join('');
    } catch (err) {
        listEl.innerHTML = `<div class="empty-state">Alt görevler yüklenemedi.</div>`;
    }
}

document.getElementById('subtaskForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeSubtaskAssignmentId) return;
    const input = document.getElementById('subtaskTitleInput');
    try {
        await api.post(`/subtasks/${activeSubtaskAssignmentId}`, { title: input.value.trim() });
        input.value = '';
        showToast('Alt görev eklendi.');
        loadSubtasks(activeSubtaskAssignmentId);
    } catch (err) {
        alert(err.message);
    }
});

async function toggleSubtask(subtaskId) {
    try {
        await api.patch(`/subtasks/${subtaskId}/toggle`);
        loadSubtasks(activeSubtaskAssignmentId);
    } catch (err) {
        alert(err.message);
    }
}

async function deleteSubtask(subtaskId) {
    try {
        await api.delete(`/subtasks/${subtaskId}`);
        loadSubtasks(activeSubtaskAssignmentId);
    } catch (err) {
        alert(err.message);
    }
}

function updateCourseSelects() {
    const optionsHtml = allCourses.map(c => `<option value="${c.id}">${escapeHtml(c.course_code ? `${c.course_code} - ${c.course_name}` : c.course_name)}</option>`).join('');
    ['assignCourse', 'examCourse', 'gradeCourse', 'schedCourse'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = optionsHtml;
    });
    const filterSelect = document.getElementById('filterCourse');
    if (filterSelect) filterSelect.innerHTML = `<option value="">Tüm Dersler</option>` + optionsHtml;
    const studySelect = document.getElementById('studyCourse');
    if (studySelect) studySelect.innerHTML = `<option value="">Genel Çalışma</option>` + optionsHtml;
    const pomoSelect = document.getElementById('pomoCourseSelect');
    if (pomoSelect) pomoSelect.innerHTML = `<option value="">Genel Çalışma</option>` + optionsHtml;
}

function requireCourseCheck() {
    if (allCourses.length === 0) {
        showToast('Önce en az bir ders eklemelisin.', 'warning');
        openCourseModal();
        return false;
    }
    return true;
}

function openCourseModal(course = null) {
    document.getElementById('courseForm').reset();
    const absGroup = document.getElementById('courseMaxAbsenceGroup');
    if (absGroup) absGroup.style.display = isUniversityUser() ? 'block' : 'none';

    if (course) {
        document.getElementById('courseModalTitle').textContent = 'Dersi Düzenle';
        document.getElementById('courseId').value = course.id;
        document.getElementById('courseCode').value = course.course_code || '';
        document.getElementById('courseName').value = course.course_name;
        document.getElementById('courseColor').value = course.color || '#6366f1';
        if (document.getElementById('courseInstructor')) document.getElementById('courseInstructor').value = course.instructor || '';
        if (document.getElementById('courseEcts')) document.getElementById('courseEcts').value = course.ects !== null && course.ects !== undefined ? course.ects : '';
        const maxEl = document.getElementById('courseMaxAbsences');
        if (maxEl) maxEl.value = (course.max_absences !== null && course.max_absences !== undefined) ? course.max_absences : '';
    } else {
        document.getElementById('courseModalTitle').textContent = 'Yeni Ders Ekle';
        document.getElementById('courseId').value = '';
        document.getElementById('courseColor').value = '#6366f1';
    }
    document.getElementById('courseModal').classList.add('open');
}

function editCourse(id) {
    const course = allCourses.find(c => c.id === id);
    if (course) openCourseModal(course);
}

document.getElementById('courseForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('courseId').value;
    const maxVal = document.getElementById('courseMaxAbsences')?.value.trim() || '';
    const ectsVal = document.getElementById('courseEcts')?.value.trim() || '';
    const payload = {
        course_code: document.getElementById('courseCode').value,
        course_name: document.getElementById('courseName').value,
        color: document.getElementById('courseColor').value,
        instructor: document.getElementById('courseInstructor')?.value || '',
        ects: ectsVal === '' ? null : Number(ectsVal),
        max_absences: maxVal === '' ? null : Number(maxVal)
    };
    try {
        if (id) await api.put(`/courses/${id}`, payload);
        else await api.post('/courses', payload);
        closeModal('courseModal');
        showToast(id ? 'Ders güncellendi.' : 'Ders eklendi.');
        await loadCourses();
        loadDashboard();
    } catch (err) {
        alert(err.message);
    }
});

async function deleteCourse(id) {
    if (!confirm('Bu dersi silersen derse ait tüm ödev, sınav ve notlar da silinecek. Emin misin?')) return;
    try {
        await api.delete(`/courses/${id}`);
        showToast('Ders silindi.', 'info');
        await loadCourses();
        loadDashboard();
    } catch (err) {
        alert(err.message);
    }
}

// --- DEVAMSIZLIK ---
function openAbsenceModal(courseId) {
    document.getElementById('absenceForm').reset();
    document.getElementById('absenceCourseId').value = courseId;
    document.getElementById('absenceDate').value = new Date().toISOString().split('T')[0];
    document.getElementById('absenceModal').classList.add('open');
}

document.getElementById('absenceForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
        await api.post('/absences', {
            course_id: document.getElementById('absenceCourseId').value,
            absence_date: document.getElementById('absenceDate').value,
            notes: document.getElementById('absenceNotes').value
        });
        closeModal('absenceModal');
        showToast('Devamsızlık kaydedildi.', 'info');
        await loadCourses();
        loadDashboard();
    } catch (err) {
        alert(err.message);
    }
});

async function deleteAbsence(id) {
    if (!confirm('Bu devamsızlık kaydını silmek istiyor musun?')) return;
    try {
        await api.delete(`/absences/${id}`);
        await loadCourses();
        loadDashboard();
    } catch (err) {
        alert(err.message);
    }
}

// --- 3. ÖDEVLER & KANBAN GÖRÜNÜMÜ ---
function setAssignmentView(mode) {
    assignmentViewMode = mode;
    document.getElementById('assignTabList')?.classList.toggle('active', mode === 'list');
    document.getElementById('assignTabKanban')?.classList.toggle('active', mode === 'kanban');

    const listEl = document.getElementById('allAssignmentsList');
    const kanbanEl = document.getElementById('kanbanBoard');
    if (listEl) listEl.style.display = mode === 'list' ? 'flex' : 'none';
    if (kanbanEl) kanbanEl.style.display = mode === 'kanban' ? 'grid' : 'none';

    if (mode === 'kanban') renderKanbanBoard();
}

function renderKanbanBoard() {
    const board = document.getElementById('kanbanBoard');
    if (!board) return;

    const columns = [
        { key: 'pending', label: 'Bekliyor' },
        { key: 'in_progress', label: 'Devam Ediyor' },
        { key: 'completed', label: 'Tamamlandı' }
    ];

    board.innerHTML = columns.map(col => {
        const items = allAssignments.filter(a => {
            const st = a.is_completed ? 'completed' : (a.status || 'pending');
            return st === col.key;
        });

        const cardsHtml = items.length === 0
            ? `<div class="empty-state" style="padding:18px 8px; font-size:0.8rem;">Bu sütunda ödev yok.</div>`
            : items.map(item => {
                const isOverdue = !item.is_completed && new Date(item.due_date) < new Date();
                const courseLabel = item.course_code ? `${item.course_code}` : item.course_name;
                return `
                    <div class="kanban-card" draggable="true"
                         data-id="${item.id}"
                         style="border-left-color: ${item.course_color || '#6366f1'};"
                         ondragstart="handleKanbanDragStart(event, ${item.id})"
                         ondragend="handleKanbanDragEnd(event)">
                        <div class="kanban-card-title">${escapeHtml(item.title)}</div>
                        ${item.description ? `<div style="font-size:0.78rem; color:var(--text-muted); margin-bottom:4px;">${escapeHtml(item.description)}</div>` : ''}
                        <div class="kanban-card-meta">
                            <span class="badge" style="background:${item.course_color}25; color:${item.course_color};">${escapeHtml(courseLabel)}</span>
                            ${getPriorityBadge(item.priority)}
                            ${getDueBadgeHtml(item.due_date, item.is_completed)}
                        </div>
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-top:8px; padding-top:6px; border-top:1px solid var(--border); font-size:0.74rem;">
                            <span class="due-text ${isOverdue ? 'overdue' : ''}">${formatShortDate(item.due_date)}</span>
                            <div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
                                <button type="button" class="btn btn-outline btn-sm" style="padding:2px 6px; font-size:0.7rem;" onclick="openSubtaskModal(${item.id}, '${escapeHtml(item.title).replace(/'/g, "\\'")}')">Alt</button>
                                <button type="button" class="btn btn-outline btn-sm" style="padding:2px 6px; font-size:0.7rem;" onclick="editAssignment(${item.id})">Düzenle</button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

        return `
            <div class="kanban-column" data-status="${col.key}"
                 ondragover="handleKanbanDragOver(event)"
                 ondragleave="handleKanbanDragLeave(event)"
                 ondrop="handleKanbanDrop(event, '${col.key}')">
                <div class="kanban-col-header">
                    <span>${col.label}</span>
                    <span class="kanban-count">${items.length}</span>
                </div>
                <div class="kanban-cards">
                    ${cardsHtml}
                </div>
            </div>
        `;
    }).join('');
}

function handleKanbanDragStart(e, id) {
    draggedAssignmentId = id;
    e.dataTransfer.setData('text/plain', String(id));
    e.dataTransfer.effectAllowed = 'move';
    setTimeout(() => e.target.classList.add('dragging'), 0);
}

function handleKanbanDragEnd(e) {
    e.target.classList.remove('dragging');
    document.querySelectorAll('.kanban-column').forEach(c => c.classList.remove('drag-over'));
}

function handleKanbanDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    e.currentTarget.classList.add('drag-over');
}

function handleKanbanDragLeave(e) {
    if (!e.currentTarget.contains(e.relatedTarget)) {
        e.currentTarget.classList.remove('drag-over');
    }
}

async function handleKanbanDrop(e, newStatus) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    const id = draggedAssignmentId || Number(e.dataTransfer.getData('text/plain'));
    draggedAssignmentId = null;
    if (!id) return;

    const item = allAssignments.find(a => a.id === id);
    if (!item) return;

    const currentStatus = item.is_completed ? 'completed' : (item.status || 'pending');
    if (currentStatus === newStatus) return;

    await updateAssignmentStatus(item, newStatus);
}

async function updateAssignmentStatus(item, newStatus) {
    const payload = {
        course_id: item.course_id,
        title: item.title,
        description: item.description || '',
        start_date: item.start_date ? toDatetimeLocalInput(item.start_date) : null,
        due_date: toDatetimeLocalInput(item.due_date),
        priority: item.priority || 'medium',
        status: newStatus,
        is_completed: newStatus === 'completed'
    };

    try {
        await api.put(`/assignments/${item.id}`, payload);
        const labelMap = { pending: 'Bekliyor', in_progress: 'Devam Ediyor', completed: 'Tamamlandı' };
        showToast(`Ödev "${labelMap[newStatus]}" olarak güncellendi.`);
        await loadAssignments();
        loadDashboard();
        loadCourses();
    } catch (err) {
        alert(err.message);
    }
}

async function loadAssignments() {
    const search = document.getElementById('filterSearch').value;
    const course_id = document.getElementById('filterCourse').value;
    const status = document.getElementById('filterStatus').value;
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (course_id) params.append('course_id', course_id);
    if (status && status !== 'all') params.append('status', status);

    try {
        allAssignments = await api.get(`/assignments?${params.toString()}`);
        const container = document.getElementById('allAssignmentsList');
        container.innerHTML = allAssignments.length === 0
            ? `<div class="empty-state">Kriterlere uygun ödev bulunamadı.</div>`
            : allAssignments.map(a => renderAssignmentCard(a, true)).join('');

        if (assignmentViewMode === 'kanban') {
            renderKanbanBoard();
        }
    } catch (err) {
        console.error(err);
    }
}

function openAssignmentModal(assignment = null) {
    if (!requireCourseCheck()) return;
    document.getElementById('assignmentForm').reset();
    if (assignment) {
        document.getElementById('assignmentModalTitle').textContent = 'Ödevi Düzenle';
        document.getElementById('assignmentId').value = assignment.id;
        document.getElementById('assignCourse').value = assignment.course_id;
        document.getElementById('assignTitle').value = assignment.title;
        document.getElementById('assignDesc').value = assignment.description || '';
        if (document.getElementById('assignStartDate')) document.getElementById('assignStartDate').value = toDatetimeLocalInput(assignment.start_date);
        document.getElementById('assignDueDate').value = toDatetimeLocalInput(assignment.due_date);
        document.getElementById('assignPriority').value = assignment.priority;
        if (document.getElementById('assignStatus')) document.getElementById('assignStatus').value = assignment.is_completed ? 'completed' : (assignment.status || 'pending');
    } else {
        document.getElementById('assignmentModalTitle').textContent = 'Yeni Ödev Ekle';
        document.getElementById('assignmentId').value = '';
        if (document.getElementById('assignStatus')) document.getElementById('assignStatus').value = 'pending';
    }
    document.getElementById('assignmentModal').classList.add('open');
}

function editAssignment(id) {
    const a = allAssignments.find(x => x.id === id);
    if (a) openAssignmentModal(a);
}

document.getElementById('assignmentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('assignmentId').value;
    const status = document.getElementById('assignStatus')?.value || 'pending';
    const payload = {
        course_id: document.getElementById('assignCourse').value,
        title: document.getElementById('assignTitle').value,
        description: document.getElementById('assignDesc').value,
        start_date: document.getElementById('assignStartDate')?.value || null,
        due_date: document.getElementById('assignDueDate').value,
        priority: document.getElementById('assignPriority').value,
        status,
        is_completed: status === 'completed'
    };
    try {
        if (id) await api.put(`/assignments/${id}`, payload);
        else await api.post('/assignments', payload);
        closeModal('assignmentModal');
        showToast(id ? 'Ödev güncellendi.' : 'Ödev eklendi.');
        loadDashboard();
        loadAssignments();
        loadCourses();
    } catch (err) {
        alert(err.message);
    }
});

async function toggleAssignment(id) {
    try {
        const updated = await api.patch(`/assignments/${id}/toggle`);
        showToast(updated.is_completed ? 'Ödev tamamlandı!' : 'Ödev tekrar aktif edildi.', updated.is_completed ? 'success' : 'info');
        loadDashboard();
        loadAssignments();
        loadCourses();
    } catch (err) {
        alert(err.message);
    }
}

async function deleteAssignment(id) {
    if (!confirm('Bu ödevi silmek istediğine emin misin?')) return;
    try {
        await api.delete(`/assignments/${id}`);
        showToast('Ödev silindi.', 'info');
        loadDashboard();
        loadAssignments();
        loadCourses();
    } catch (err) {
        alert(err.message);
    }
}

document.getElementById('filterSearch').addEventListener('input', loadAssignments);
document.getElementById('filterCourse').addEventListener('change', loadAssignments);
document.getElementById('filterStatus').addEventListener('change', loadAssignments);

// --- 4. SINAVLARIM ---
function openExamModal(exam = null) {
    if (!requireCourseCheck()) return;
    document.getElementById('examForm').reset();
    if (exam) {
        document.getElementById('examModalTitle').textContent = 'Sınavı Düzenle';
        document.getElementById('examId').value = exam.id;
        document.getElementById('examCourse').value = exam.course_id;
        document.getElementById('examType').value = exam.exam_type;
        document.getElementById('examDate').value = toDatetimeLocalInput(exam.exam_date);
        document.getElementById('examNotes').value = exam.notes || '';
    } else {
        document.getElementById('examModalTitle').textContent = 'Yeni Sınav Ekle';
        document.getElementById('examId').value = '';
    }
    document.getElementById('examModal').classList.add('open');
}

function editExam(id) {
    const ex = allExams.find(x => x.id === id);
    if (ex) openExamModal(ex);
}

async function loadExams() {
    try {
        allExams = await api.get('/exams');
        const container = document.getElementById('examsList');
        if (allExams.length === 0) {
            container.innerHTML = `<div class="empty-state">Henüz planlanmış sınav bulunmuyor.</div>`;
            return;
        }
        const now = new Date();
        container.innerHTML = allExams.map(ex => `
            <div class="assignment-item">
                <div class="assignment-left"><div>
                    <div class="assignment-title">${escapeHtml(ex.exam_type)} — ${escapeHtml(ex.course_code ? `${ex.course_code} - ${ex.course_name}` : ex.course_name)}</div>
                    ${ex.notes ? `<div class="assignment-desc">${escapeHtml(ex.notes)}</div>` : ''}
                    <div class="badges-row">
                        <span class="badge" style="background: ${ex.course_color}25; color: ${ex.course_color};">${formatDate(ex.exam_date)}</span>
                        <span class="countdown-pill">${getExamCountdownText(ex.exam_date, now)}</span>
                    </div>
                </div></div>
                <div style="display: flex; gap: 6px;">
                    <button class="btn btn-outline btn-sm" onclick="editExam(${ex.id})">Düzenle</button>
                    <button class="btn btn-danger-ghost btn-sm" onclick="deleteExam(${ex.id})">Sil</button>
                </div>
            </div>
        `).join('');
    } catch (err) {
        console.error(err);
    }
}

document.getElementById('examForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('examId').value;
    const payload = {
        course_id: document.getElementById('examCourse').value,
        exam_type: document.getElementById('examType').value,
        exam_date: document.getElementById('examDate').value,
        notes: document.getElementById('examNotes').value
    };
    try {
        if (id) await api.put(`/exams/${id}`, payload);
        else await api.post('/exams', payload);
        closeModal('examModal');
        showToast(id ? 'Sınav güncellendi.' : 'Sınav eklendi.');
        await loadExams();
        loadDashboard();
    } catch (err) {
        alert(err.message);
    }
});

async function deleteExam(id) {
    if (!confirm('Bu sınavı silmek istiyor musun?')) return;
    try {
        await api.delete(`/exams/${id}`);
        showToast('Sınav silindi.', 'info');
        await loadExams();
        loadDashboard();
    } catch (err) {
        alert(err.message);
    }
}

// --- 5. NOT TAKİBİ & ORTALAMA SİMÜLATÖRÜ ---
function openGradeModal(grade = null) {
    if (!requireCourseCheck()) return;
    document.getElementById('gradeForm').reset();
    if (grade) {
        document.getElementById('gradeModalTitle').textContent = 'Notu Düzenle';
        document.getElementById('gradeId').value = grade.id;
        document.getElementById('gradeCourse').value = grade.course_id;
        document.getElementById('gradeTitle').value = grade.title;
        document.getElementById('gradeScore').value = Number(grade.score);
        document.getElementById('gradeWeight').value = Number(grade.weight);
    } else {
        document.getElementById('gradeModalTitle').textContent = 'Not Ekle';
        document.getElementById('gradeId').value = '';
    }
    document.getElementById('gradeModal').classList.add('open');
}

function editGrade(id) {
    const g = allGrades.find(x => x.id === id);
    if (g) openGradeModal(g);
}

function calcTargetScore(courseId, earnedWeighted, remainingWeight) {
    const target = Number(document.getElementById(`targetAvg_${courseId}`).value);
    const outEl = document.getElementById(`targetRes_${courseId}`);
    if (isNaN(target) || target < 0 || target > 100) {
        outEl.textContent = '0 - 100 arası hedef girin.';
        return;
    }
    const needed = ((target * 100) - earnedWeighted) / remainingWeight;
    if (needed <= 0) outEl.innerHTML = `<strong style="color: var(--accent-emerald);">Hedefi şimdiden garantiledin!</strong>`;
    else if (needed > 100) outEl.innerHTML = `<strong style="color: var(--danger);">Gereken: ${needed.toFixed(1)} (100 üzeri)</strong>`;
    else outEl.innerHTML = `Kalan %${remainingWeight} için gereken not: <strong style="color: var(--primary);">${needed.toFixed(2)}</strong> <span style="font-size:0.75rem; color:var(--text-muted);">(Resmi baraj hariç)</span>`;
}

async function loadGrades() {
    try {
        allGrades = await api.get('/grades');
        const bannerEl = document.getElementById('overallGpaBanner');
        const container = document.getElementById('gradesContainer');
        const showGpa = isUniversityUser();

        const disclaimerHtml = `
            <div class="grade-disclaimer">
                <strong>Bilgilendirme — Bu hesaplamalar neden yalnızca tahmindir?</strong>
                <p style="margin: 6px 0 8px;">
                    Burada gördüğün ortalama${showGpa ? ', harf notu ve hedef not' : ' ve hedef not'} sonuçları, yalnızca girdiğin puanların ve yüzdelik ağırlıkların matematiksel bir özetidir. Okulunun resmi sistemindeki bazı kurallar bu ekranda otomatik hesaplanmaz:
                </p>
                <ul style="margin: 0 0 8px 18px; padding: 0; line-height: 1.55;">
                    <li><strong>Çan eğrisi / bağıl değerlendirme:</strong> Sınıfın genel başarısına göre değişen harf sınırları veya puan düzeltmeleri burada yer almaz.</li>
                    <li><strong>Alt baraj ve geçme şartları:</strong> Finalden en az belirli bir puan alma zorunluluğu, proje/ödev teslim şartı veya ders geçme barajı hesaba katılmaz.</li>
                    <li><strong>Devamsızlık ve disiplin durumu:</strong> Devamsızlıktan kalma (NA/DZ) gibi durumlar not ortalaman yüksek görünse bile dersi geçmeni engelleyebilir.</li>
                    <li><strong>Ağırlık ve yuvarlama farkları:</strong> Tüm notların toplam ağırlığı %100'e ulaşmadıysa veya okulun virgülden sonra yuvarlama kuralı farklıysa sonuç sapabilir.</li>
                </ul>
                <div>
                    Kesin durumun için her zaman okulunun resmi öğrenci bilgi sistemini (OBS / e-Okul) ve ders izlenceni (syllabus) esas al.
                </div>
            </div>
        `;

        const overallInfo = computeOverall100Average(allGrades);
        const activeTable = getActiveGpaTable();
        const gpa4Info = showGpa ? computeOverall4Gpa(allGrades) : { gpa: null, isWeighted: false };
        const summaryPreview = activeTable
            .slice(0, 3)
            .map(r => `${r.letter}: ${r.min}+`)
            .join(' • ');

        const scaleSelectorHtml = showGpa ? `
            <div class="gpa-controls-bar no-print">
                <div class="gpa-controls-left">
                    <button type="button" class="btn btn-outline btn-sm" onclick="openGradingScaleModal()">
                        Notlandırma Sistemini Seç
                    </button>
                    <span class="gpa-scale-summary">${escapeHtml(summaryPreview)}</span>
                </div>
                ${gpa4Info.gpa !== null ? `<span class="gpa-badge-4">GPA: ${gpa4Info.gpa.toFixed(2)} / 4.00</span>` : ''}
            </div>
        ` : '';

        if (bannerEl) {
            if (overallInfo.avg !== null) {
                bannerEl.innerHTML = `
                    <div class="overall-gpa-banner">
                        <div>
                            <strong>Tahmini Dönem Ortalaması (100'lük Sistem)</strong>
                            <div class="gpa-note">${overallInfo.isWeighted ? 'Girilen kredi/AKTS ağırlıklarına göre hesaplandı.' : 'Aritmetik ortalama olarak hesaplandı (AKTS girerseniz kredi ağırlıklı olur).'}</div>
                        </div>
                        <span class="avg-pill" style="font-size:1.05rem; padding:8px 16px;">${overallInfo.avg.toFixed(2)} / 100</span>
                    </div>
                    ${scaleSelectorHtml}
                    ${disclaimerHtml}
                `;
            } else {
                bannerEl.innerHTML = `${scaleSelectorHtml}${disclaimerHtml}`;
            }
        }

        if (allGrades.length === 0) {
            container.innerHTML = `<div class="empty-state">Henüz not girişi yapmadın.</div>`;
            return;
        }

        const grouped = {};
        allGrades.forEach(g => {
            if (!grouped[g.course_id]) {
                grouped[g.course_id] = { course_id: g.course_id, course_name: g.course_name, course_code: g.course_code, color: g.course_color, ects: g.ects, items: [] };
            }
            grouped[g.course_id].items.push(g);
        });

        container.innerHTML = Object.values(grouped).map(group => {
            let weightedSum = 0, totalWeight = 0;
            group.items.forEach(item => { weightedSum += Number(item.score) * Number(item.weight); totalWeight += Number(item.weight); });
            const average = totalWeight > 0 ? (weightedSum / totalWeight).toFixed(2) : '0.00';
            const letterInfo = showGpa ? scoreToLetterAndGpa(average) : null;
            const remainingWeight = 100 - totalWeight;
            const title = group.course_code ? `${group.course_code} - ${group.course_name}` : group.course_name;

            const simulatorHtml = remainingWeight > 0 ? `
                <div class="grade-sim-box">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong>Hedef Ortalama (Tahmini):</strong>
                        <input type="number" id="targetAvg_${group.course_id}" value="60" min="0" max="100" class="form-control" style="width:78px; padding:5px 8px;" oninput="calcTargetScore(${group.course_id}, ${weightedSum}, ${remainingWeight})">
                    </div>
                    <div id="targetRes_${group.course_id}">Kalan %${remainingWeight} için gereken not: <strong style="color:var(--primary);">${Math.max(0, ((60 * 100) - weightedSum) / remainingWeight).toFixed(2)}</strong> <span style="font-size:0.75rem; color:var(--text-muted);">(Resmi baraj hariç)</span></div>
                </div>` : '';

            return `
                <div class="grade-course-card" style="border-top: 5px solid ${group.color};">
                    <div class="grade-header">
                        <h3 class="panel-title">${escapeHtml(title)} ${showGpa && group.ects ? `<span class="course-meta-pill">${Number(group.ects)} AKTS</span>` : ''}</h3>
                        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                            ${showGpa && letterInfo ? `<span class="letter-pill">${letterInfo.letter} (${letterInfo.point.toFixed(1)})</span>` : ''}
                            <span class="avg-pill">Ağırlıklı Ortalama: ${average} (%${totalWeight})</span>
                        </div>
                    </div>
                    ${group.items.map(item => `
                        <div class="grade-row">
                            <div><strong>${escapeHtml(item.title)}</strong> <span style="color:var(--text-muted); font-size:0.85rem; margin-left:8px;">(Etki: %${Number(item.weight)})</span></div>
                            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                <span class="badge" style="background:rgba(99,102,241,0.14); color:var(--primary); font-size:0.9rem;">${Number(item.score)} Puan</span>
                                <button class="btn btn-outline btn-sm no-print" onclick="editGrade(${item.id})">Düzenle</button>
                                <button class="btn btn-danger-ghost btn-sm no-print" onclick="deleteGrade(${item.id})">Sil</button>
                            </div>
                        </div>
                    `).join('')}
                    ${simulatorHtml}
                </div>
            `;
        }).join('');
    } catch (err) {
        console.error(err);
    }
}

document.getElementById('gradeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('gradeId').value;
    const payload = {
        course_id: document.getElementById('gradeCourse').value,
        title: document.getElementById('gradeTitle').value,
        score: document.getElementById('gradeScore').value,
        weight: document.getElementById('gradeWeight').value
    };
    try {
        if (id) await api.put(`/grades/${id}`, payload);
        else await api.post('/grades', payload);
        closeModal('gradeModal');
        showToast(id ? 'Not güncellendi.' : 'Not kaydedildi.');
        loadGrades();
        loadDashboard();
    } catch (err) {
        alert(err.message);
    }
});

async function deleteGrade(id) {
    if (!confirm('Bu notu silmek istiyor musun?')) return;
    try {
        await api.delete(`/grades/${id}`);
        loadGrades();
        loadDashboard();
    } catch (err) {
        alert(err.message);
    }
}

// --- 6. HAFTALIK DERS PROGRAMI ---
function openScheduleModal(slot = null) {
    if (!requireCourseCheck()) return;
    document.getElementById('scheduleForm').reset();
    if (slot) {
        document.getElementById('scheduleModalTitle').textContent = 'Ders Saatini Düzenle';
        document.getElementById('scheduleId').value = slot.id;
        document.getElementById('schedCourse').value = slot.course_id;
        document.getElementById('schedDay').value = slot.day_of_week;
        document.getElementById('schedStart').value = slot.start_time.slice(0, 5);
        document.getElementById('schedEnd').value = slot.end_time.slice(0, 5);
        document.getElementById('schedRoom').value = slot.classroom || '';
    } else {
        document.getElementById('scheduleModalTitle').textContent = 'Ders Saati Ekle';
        document.getElementById('scheduleId').value = '';
    }
    document.getElementById('scheduleModal').classList.add('open');
}

function editSchedule(id) {
    const slot = allSchedules.find(s => s.id === id);
    if (slot) openScheduleModal(slot);
}

async function loadSchedule() {
    const days = [
        { id: 1, name: 'Pazartesi' }, { id: 2, name: 'Salı' }, { id: 3, name: 'Çarşamba' },
        { id: 4, name: 'Perşembe' }, { id: 5, name: 'Cuma' }, { id: 6, name: 'Cumartesi' }, { id: 7, name: 'Pazar' }
    ];
    try {
        allSchedules = await api.get('/schedules');
        document.getElementById('scheduleGrid').innerHTML = days.map(day => {
            const dayItems = allSchedules.filter(i => i.day_of_week === day.id);
            return `
                <div class="day-column">
                    <div class="day-header">${day.name}</div>
                    ${dayItems.length === 0 ? `<div style="font-size:0.82rem; color:var(--text-muted);">Ders yok</div>` : dayItems.map(slot => `
                        <div class="schedule-slot" style="border-left-color: ${slot.course_color};">
                            <div>
                                <div style="font-weight:700; font-size:0.9rem;">${escapeHtml(slot.course_name)}</div>
                                <div style="font-size:0.8rem; color:var(--text-muted);">${slot.start_time.slice(0,5)} - ${slot.end_time.slice(0,5)} ${slot.classroom ? `• ${escapeHtml(slot.classroom)}` : ''}</div>
                            </div>
                            <div class="no-print" style="display:flex; gap:4px; align-items:center;">
                                <button class="btn btn-outline btn-sm" style="padding:2px 6px; font-size:0.72rem;" onclick="editSchedule(${slot.id})">Düzenle</button>
                                <button class="btn btn-danger-ghost btn-sm" style="padding:2px 6px;" onclick="deleteSchedule(${slot.id})">&times;</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        }).join('');
    } catch (err) {
        console.error(err);
    }
}

document.getElementById('scheduleForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('scheduleId').value;
    const start_time = document.getElementById('schedStart').value;
    const end_time = document.getElementById('schedEnd').value;
    if (end_time <= start_time) { alert('Bitiş saati başlangıç saatinden sonra olmalıdır.'); return; }
    const payload = { course_id: document.getElementById('schedCourse').value, day_of_week: document.getElementById('schedDay').value, start_time, end_time, classroom: document.getElementById('schedRoom').value };
    try {
        if (id) await api.put(`/schedules/${id}`, payload);
        else await api.post('/schedules', payload);
        closeModal('scheduleModal');
        showToast('Ders programı güncellendi.');
        loadSchedule();
        loadDashboard();
    } catch (err) {
        alert(err.message);
    }
});

async function deleteSchedule(id) {
    try {
        await api.delete(`/schedules/${id}`);
        loadSchedule();
        loadDashboard();
    } catch (err) {
        alert(err.message);
    }
}

// --- 7. POMODORO & ÇALIŞMA SÜRESİ ---
let pomoTotalSeconds = 25 * 60, pomoRemainingSeconds = 25 * 60, pomoInterval = null, pomoEndTimestamp = null, pomoCurrentLabel = 'Odaklanma';
const POMO_STORAGE_KEY = 'odoventa_pomo_state', PENDING_STUDY_KEY = 'odoventa_pending_study';

function savePomoState(isRunning) {
    localStorage.setItem(POMO_STORAGE_KEY, JSON.stringify({ totalSeconds: pomoTotalSeconds, remainingSeconds: pomoRemainingSeconds, label: pomoCurrentLabel, isRunning, endTimestamp: isRunning ? pomoEndTimestamp : null }));
}
function clearPomoState() { localStorage.removeItem(POMO_STORAGE_KEY); document.title = 'Odoventa | Kontrol Paneli'; }
function updatePomodoroDisplay() {
    const mins = Math.floor(pomoRemainingSeconds / 60), secs = pomoRemainingSeconds % 60;
    const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    const display = document.getElementById('pomoDisplay');
    if (display) display.textContent = formatted;
    document.title = pomoInterval ? `${formatted} - ${pomoCurrentLabel} | Odoventa` : 'Odoventa | Kontrol Paneli';
}
function setPomodoroMode(minutes, label, btnEl) {
    clearInterval(pomoInterval); pomoInterval = null; pomoEndTimestamp = null;
    pomoTotalSeconds = minutes * 60; pomoRemainingSeconds = minutes * 60; pomoCurrentLabel = label; clearPomoState();
    document.querySelectorAll('.pomo-mode-btn').forEach(b => b.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');
    document.getElementById('pomoStartBtn').textContent = 'Başlat';
    document.getElementById('pomoStatusText').textContent = `${label} Oturumu Hazır`;
    updatePomodoroDisplay();
}
function startPomodoroTicker() {
    const btn = document.getElementById('pomoStartBtn'), statusEl = document.getElementById('pomoStatusText');
    btn.textContent = 'Duraklat'; statusEl.textContent = `${pomoCurrentLabel} Devam Ediyor...`;
    pomoEndTimestamp = Date.now() + (pomoRemainingSeconds * 1000); savePomoState(true);
    pomoInterval = setInterval(async () => {
        const left = Math.max(0, Math.ceil((pomoEndTimestamp - Date.now()) / 1000));
        pomoRemainingSeconds = left; updatePomodoroDisplay();
        if (left <= 0) {
            playPomodoroBeep();
            clearInterval(pomoInterval); pomoInterval = null; pomoEndTimestamp = null; clearPomoState();
            btn.textContent = 'Başlat'; statusEl.textContent = `${pomoCurrentLabel} Tamamlandı!`;
            if (pomoCurrentLabel === 'Odaklanma') {
                const m = Math.round(pomoTotalSeconds / 60);
                await recordPomodoroMinutes(m);
                showToast(`${m} dk odaklanma kaydedildi!`);
            } else {
                showToast('Mola bitti, yeni oturuma hazır!', 'info');
            }
            resetPomodoro();
        }
    }, 1000);
}
function togglePomodoro() {
    if (pomoInterval) {
        clearInterval(pomoInterval); pomoInterval = null; pomoEndTimestamp = null; savePomoState(false);
        document.getElementById('pomoStartBtn').textContent = 'Devam Et';
        document.getElementById('pomoStatusText').textContent = `${pomoCurrentLabel} Duraklatıldı`;
        updatePomodoroDisplay(); return;
    }
    startPomodoroTicker();
}
function resetPomodoro() {
    clearInterval(pomoInterval); pomoInterval = null; pomoEndTimestamp = null; clearPomoState();
    pomoRemainingSeconds = pomoTotalSeconds;
    document.getElementById('pomoStartBtn').textContent = 'Başlat';
    document.getElementById('pomoStatusText').textContent = `${pomoCurrentLabel} Oturumu Hazır`;
    updatePomodoroDisplay();
}
function restorePomodoroOnLoad() {
    try {
        const raw = localStorage.getItem(POMO_STORAGE_KEY);
        if (!raw) return;
        const st = JSON.parse(raw);
        pomoTotalSeconds = st.totalSeconds || 1500; pomoCurrentLabel = st.label || 'Odaklanma';
        if (st.isRunning && st.endTimestamp) {
            const left = Math.ceil((st.endTimestamp - Date.now()) / 1000);
            if (left > 0) { pomoRemainingSeconds = left; updatePomodoroDisplay(); startPomodoroTicker(); }
            else { clearPomoState(); }
        } else {
            pomoRemainingSeconds = st.remainingSeconds || pomoTotalSeconds;
            updatePomodoroDisplay();
        }
    } catch (e) { clearPomoState(); }
}
async function saveCurrentPomodoro() {
    const m = Math.round((pomoTotalSeconds - pomoRemainingSeconds) / 60);
    if (m < 5) { showToast('Kaydetmek için en az 5 dakika odaklanmış olmalısın.', 'warning'); return; }
    await recordPomodoroMinutes(m);
    showToast(`${m} dk çalışma kaydedildi!`);
    resetPomodoro();
}
async function recordPomodoroMinutes(minutes) {
    const payload = { course_id: document.getElementById('pomoCourseSelect').value || null, duration_minutes: minutes, notes: document.getElementById('pomoNoteInput').value.trim() || `Pomodoro (${minutes} dk)` };
    try { await api.post('/study', payload); loadStudySessions(); loadDashboard(); }
    catch (err) { const p = JSON.parse(localStorage.getItem(PENDING_STUDY_KEY) || '[]'); p.push(payload); localStorage.setItem(PENDING_STUDY_KEY, JSON.stringify(p)); }
}
async function flushPendingStudySessions() {
    const raw = localStorage.getItem(PENDING_STUDY_KEY);
    if (!raw) return;
    let pending = []; try { pending = JSON.parse(raw); } catch (e) { localStorage.removeItem(PENDING_STUDY_KEY); return; }
    const rem = [];
    for (const item of pending) { try { await api.post('/study', item); } catch (e) { rem.push(item); } }
    if (rem.length > 0) localStorage.setItem(PENDING_STUDY_KEY, JSON.stringify(rem));
    else localStorage.removeItem(PENDING_STUDY_KEY);
}
function openStudyModal() { document.getElementById('studyForm').reset(); document.getElementById('studyDate').value = new Date().toISOString().split('T')[0]; document.getElementById('studyModal').classList.add('open'); }
async function loadStudySessions() {
    try {
        const data = await api.get('/study');
        document.getElementById('studyTodayVal').textContent = `${data.summary.today_minutes} dk`;
        document.getElementById('studyWeekVal').textContent = `${data.summary.week_minutes} dk`;
        document.getElementById('studyTotalVal').textContent = `${(data.summary.total_minutes / 60).toFixed(1)} sa`;
        const container = document.getElementById('studySessionsList');
        container.innerHTML = data.sessions.length === 0 ? `<div class="empty-state">Henüz çalışma kaydı eklemedin.</div>` : data.sessions.map(s => `
            <div class="assignment-item">
                <div class="assignment-left"><div>
                    <div class="assignment-title">${escapeHtml(s.course_name || 'Genel Çalışma')} — ${s.duration_minutes} dakika</div>
                    ${s.notes ? `<div class="assignment-desc">${escapeHtml(s.notes)}</div>` : ''}
                    <div class="badges-row"><span class="badge" style="background:${(s.course_color || '#6366f1')}25; color:${s.course_color || '#6366f1'};">${new Date(s.study_date).toLocaleDateString('tr-TR', { day:'2-digit', month:'long', year:'numeric' })}</span></div>
                </div></div>
                <button class="btn btn-danger-ghost btn-sm" onclick="deleteStudy(${s.id})">Sil</button>
            </div>
        `).join('');
    } catch (err) { console.error(err); }
}
document.getElementById('studyForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
        await api.post('/study', { course_id: document.getElementById('studyCourse').value || null, duration_minutes: document.getElementById('studyMinutes').value, study_date: document.getElementById('studyDate').value, notes: document.getElementById('studyNotes').value });
        closeModal('studyModal'); showToast('Çalışma kaydı eklendi.'); loadStudySessions(); loadDashboard();
    } catch (err) { alert(err.message); }
});
async function deleteStudy(id) { try { await api.delete(`/study/${id}`); loadStudySessions(); loadDashboard(); } catch (err) { alert(err.message); } }

// --- 8. TAKVİM ---
function setCalendarView(mode) {
    calendarViewMode = mode;
    document.getElementById('calTabMonth')?.classList.toggle('active', mode === 'month');
    document.getElementById('calTabWeek')?.classList.toggle('active', mode === 'week');
    loadCalendar();
}

function changeCalendarPeriod(delta) {
    if (calendarViewMode === 'week') calCurrentDate.setDate(calCurrentDate.getDate() + delta * 7);
    else calCurrentDate.setMonth(calCurrentDate.getMonth() + delta);
    loadCalendar();
}

function resetCalendarMonth() {
    calCurrentDate = new Date();
    loadCalendar();
}

function openEventModal() {
    document.getElementById('eventForm').reset();
    document.getElementById('eventDate').value = new Date().toISOString().split('T')[0];
    document.getElementById('eventColor').value = '#8b5cf6';
    document.getElementById('eventModal').classList.add('open');
}

document.getElementById('eventForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
        await api.post('/events', {
            title: document.getElementById('eventTitle').value,
            event_date: document.getElementById('eventDate').value,
            category: document.getElementById('eventCategory').value,
            color: document.getElementById('eventColor').value,
            notes: document.getElementById('eventNotes').value
        });
        closeModal('eventModal');
        showToast('Etkinlik takvime eklendi.');
        loadCalendar();
    } catch (err) {
        alert(err.message);
    }
});

async function deleteCalendarEvent(id) {
    if (!confirm('Bu etkinliği silmek istiyor musun?')) return;
    try {
        await api.delete(`/events/${id}`);
        showToast('Etkinlik silindi.', 'info');
        loadCalendar();
    } catch (err) {
        alert(err.message);
    }
}

async function exportCalendarICS() {
    try {
        const [assignments, exams, events] = await Promise.all([api.get('/assignments'), api.get('/exams'), api.get('/events')]);
        const toICS = (d) => new Date(d).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
        const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Odoventa//Akademik Takvim//TR'];
        assignments.forEach(a => ics.push('BEGIN:VEVENT', `UID:assign-${a.id}@odoventa`, `DTSTAMP:${toICS(new Date())}`, `DTSTART:${toICS(a.due_date)}`, `SUMMARY:Ödev: ${a.title} (${a.course_name})`, 'END:VEVENT'));
        exams.forEach(ex => ics.push('BEGIN:VEVENT', `UID:exam-${ex.id}@odoventa`, `DTSTAMP:${toICS(new Date())}`, `DTSTART:${toICS(ex.exam_date)}`, `SUMMARY:Sınav: ${ex.exam_type} - ${ex.course_name}`, 'END:VEVENT'));
        events.forEach(ev => ics.push('BEGIN:VEVENT', `UID:ev-${ev.id}@odoventa`, `DTSTAMP:${toICS(new Date())}`, `DTSTART:${toICS(ev.event_date)}`, `SUMMARY:${ev.category}: ${ev.title}`, 'END:VEVENT'));
        ics.push('END:VCALENDAR');
        const blob = new Blob([ics.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a'); link.href = url; link.download = 'odoventa-akademik-takvim.ics'; link.click(); URL.revokeObjectURL(url);
    } catch (err) { alert('Takvim dışa aktarılırken hata oluştu: ' + err.message); }
}

async function loadCalendar() {
    try {
        const [assignments, exams, schedules, events] = await Promise.all([
            api.get('/assignments'), api.get('/exams'), api.get('/schedules'), api.get('/events')
        ]);
        allEvents = events;
        const grid = document.getElementById('calendarGrid');
        const monthNames = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
        const today = new Date();

        const dayEventsList = [];
        assignments.forEach(a => { const d = new Date(a.due_date); dayEventsList.push({ y: d.getFullYear(), m: d.getMonth(), d: d.getDate(), label: `Ödev: ${a.title}`, color: a.course_color || '#6366f1' }); });
        exams.forEach(ex => { const d = new Date(ex.exam_date); dayEventsList.push({ y: d.getFullYear(), m: d.getMonth(), d: d.getDate(), label: `Sınav: ${ex.exam_type}`, color: '#e11d48' }); });
        events.forEach(ev => { const d = new Date(ev.event_date); dayEventsList.push({ y: d.getFullYear(), m: d.getMonth(), d: d.getDate(), label: `${ev.category}: ${ev.title}`, color: ev.color || '#8b5cf6', eventId: ev.id }); });

        if (calendarViewMode === 'week') {
            grid.className = 'weekly-cal-grid';
            const dayNames = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
            const start = new Date(calCurrentDate);
            const offset = start.getDay() === 0 ? 6 : start.getDay() - 1;
            start.setDate(start.getDate() - offset);
            const end = new Date(start); end.setDate(start.getDate() + 6);
            document.getElementById('calendarMonthTitle').textContent = `${start.getDate()} ${monthNames[start.getMonth()]} — ${end.getDate()} ${monthNames[end.getMonth()]} ${end.getFullYear()}`;

            let html = '';
            for (let i = 0; i < 7; i++) {
                const cur = new Date(start); cur.setDate(start.getDate() + i);
                const isToday = cur.getFullYear() === today.getFullYear() && cur.getMonth() === today.getMonth() && cur.getDate() === today.getDate();
                const dbDay = i + 1;
                const slots = schedules.filter(s => Number(s.day_of_week) === dbDay).sort((a, b) => a.start_time.localeCompare(b.start_time));
                const evs = dayEventsList.filter(e => e.y === cur.getFullYear() && e.m === cur.getMonth() && e.d === cur.getDate());

                html += `
                    <div class="weekly-cal-col ${isToday ? 'today' : ''}">
                        <div class="weekly-cal-head">${dayNames[i]} • ${cur.getDate()} ${monthNames[cur.getMonth()].slice(0,3)}</div>
                        ${slots.map(s => `<div class="cal-event-pill" style="background:${s.course_color}33; color:${s.course_color}; border:1px solid ${s.course_color}55;" title="${escapeHtml(s.course_name)}">${s.start_time.slice(0,5)} ${escapeHtml(s.course_name)}</div>`).join('')}
                        ${evs.map(e => `<div class="cal-event-pill" style="background:${e.color}; display:flex; justify-content:space-between; align-items:center;" title="${escapeHtml(e.label)}"><span>${escapeHtml(e.label)}</span>${e.eventId ? `<span style="cursor:pointer; margin-left:4px;" onclick="deleteCalendarEvent(${e.eventId})">&times;</span>` : ''}</div>`).join('')}
                        ${slots.length === 0 && evs.length === 0 ? `<div style="font-size:0.74rem; color:var(--text-muted);">Kayıt yok</div>` : ''}
                    </div>
                `;
            }
            grid.innerHTML = html;
            return;
        }

        grid.className = 'calendar-grid';
        const year = calCurrentDate.getFullYear(), month = calCurrentDate.getMonth();
        document.getElementById('calendarMonthTitle').textContent = `${monthNames[month]} ${year}`;
        const dayHeaders = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
        let html = dayHeaders.map(d => `<div class="cal-day-name">${d}</div>`).join('');
        const startOffset = new Date(year, month, 1).getDay() === 0 ? 6 : new Date(year, month, 1).getDay() - 1;
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        for (let i = 0; i < startOffset; i++) html += `<div class="cal-cell empty"></div>`;
        for (let day = 1; day <= daysInMonth; day++) {
            const isToday = today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
            const evs = dayEventsList.filter(e => e.y === year && e.m === month && e.d === day);
            html += `<div class="cal-cell ${isToday ? 'today' : ''}"><div class="cal-date-num">${day}</div>${evs.map(ev => `<div class="cal-event-pill" style="background:${ev.color};" title="${escapeHtml(ev.label)}">${escapeHtml(ev.label)}</div>`).join('')}</div>`;
        }
        grid.innerHTML = html;
    } catch (err) {
        console.error(err);
    }
}

// --- 9. HEDEFLERİM ---
function openGoalModal() {
    document.getElementById('goalForm').reset();
    document.getElementById('goalModal').classList.add('open');
}

async function loadGoals() {
    try {
        const goals = await api.get('/goals');
        const container = document.getElementById('goalsList');
        if (!container) return;

        if (!goals || goals.length === 0) {
            container.innerHTML = `<div class="empty-state">Henüz hedef eklemedin. Sağ üstten günlük, haftalık veya aylık hedef ekleyerek başla!</div>`;
            return;
        }

        const typeLabel = { daily: 'Günlük', weekly: 'Haftalık', monthly: 'Aylık' };
        const metricUnit = { minutes: 'dk', tasks: 'ödev', custom: 'birim' };

        container.innerHTML = goals.map(g => `
            <div class="goal-card ${g.is_completed ? 'completed' : ''}">
                <div class="goal-top-row">
                    <div>
                        <span class="badge" style="background:rgba(99,102,241,0.14); color:var(--primary); margin-right:6px;">${typeLabel[g.goal_type] || 'Hedef'}</span>
                        <strong>${escapeHtml(g.title)}</strong>
                    </div>
                    <div style="display:flex; gap:6px; align-items:center;">
                        <span class="badge" style="background:rgba(16,185,129,0.14); color:var(--accent-emerald);">%${g.progress_pct}</span>
                        <button class="btn btn-outline btn-sm" onclick="toggleGoal(${g.id})">${g.is_completed ? 'Geri Al' : 'Tamamla'}</button>
                        <button class="btn btn-danger-ghost btn-sm" onclick="deleteGoal(${g.id})">Sil</button>
                    </div>
                </div>
                <div style="font-size:0.8rem; color:var(--text-muted); margin-bottom:6px;">
                    İlerleme: <strong>${g.live_current}</strong> / ${Number(g.target_value)} ${metricUnit[g.metric_type] || ''}
                </div>
                <div class="progress-track">
                    <div class="progress-fill" style="width:${g.progress_pct}%; background:${g.is_completed ? 'var(--accent-emerald)' : 'linear-gradient(90deg, var(--primary), var(--secondary))'};"></div>
                </div>
            </div>
        `).join('');
    } catch (err) {
        console.error(err);
    }
}

document.getElementById('goalForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
        await api.post('/goals', {
            title: document.getElementById('goalTitle').value,
            goal_type: document.getElementById('goalType').value,
            metric_type: document.getElementById('goalMetric').value,
            target_value: Number(document.getElementById('goalTarget').value)
        });
        closeModal('goalModal');
        showToast('Hedef eklendi!');
        loadGoals();
    } catch (err) {
        alert(err.message);
    }
});

async function toggleGoal(id) {
    try {
        await api.patch(`/goals/${id}/toggle`);
        showToast('Hedef durumu güncellendi.', 'info');
        loadGoals();
    } catch (err) {
        alert(err.message);
    }
}

async function deleteGoal(id) {
    if (!confirm('Bu hedefi silmek istiyor musun?')) return;
    try {
        await api.delete(`/goals/${id}`);
        showToast('Hedef silindi.', 'info');
        loadGoals();
    } catch (err) {
        alert(err.message);
    }
}

// --- 10. İSTATİSTİKLER & AKILLI ANALİZ ---
async function loadAnalytics() {
    try {
        const [dashData, grades, studyData] = await Promise.all([api.get('/dashboard'), api.get('/grades'), api.get('/study')]);
        const total = dashData.stats.pendingAssignments + dashData.stats.completedAssignments;
        const pct = total > 0 ? Math.round((dashData.stats.completedAssignments / total) * 100) : 0;
        document.getElementById('analyticsCompletionBox').innerHTML = `<div style="font-size:2.4rem; font-weight:800; color:var(--accent-emerald); margin-bottom:6px;">%${pct}</div><p style="font-size:0.88rem; color:var(--text-muted); margin-bottom:14px;">Toplam ${total} ödevden ${dashData.stats.completedAssignments} tanesini tamamladın.</p><div class="progress-track"><div class="progress-fill" style="width:${pct}%; background:linear-gradient(90deg, #10b981, #06b6d4);"></div></div>`;

        const gradesChartEl = document.getElementById('analyticsGradesChart');
        if (grades.length === 0) gradesChartEl.innerHTML = `<div class="empty-state">Grafik için henüz not girilmemiş.</div>`;
        else {
            const grouped = {};
            grades.forEach(g => { if (!grouped[g.course_id]) grouped[g.course_id] = { name: g.course_name, color: g.course_color, wSum: 0, wTotal: 0 }; grouped[g.course_id].wSum += Number(g.score) * Number(g.weight); grouped[g.course_id].wTotal += Number(g.weight); });
            gradesChartEl.innerHTML = Object.values(grouped).map(item => { const avg = item.wTotal > 0 ? (item.wSum / item.wTotal).toFixed(1) : 0; return `<div class="chart-row"><div class="chart-row-top"><span>${escapeHtml(item.name)}</span><span style="color:${item.color};">${avg} / 100</span></div><div class="progress-track"><div class="progress-fill" style="width:${Math.min(avg, 100)}%; background:${item.color};"></div></div></div>`; }).join('');
        }

        const studyChartEl = document.getElementById('analyticsStudyChart');
        if (!studyData.sessions || studyData.sessions.length === 0) studyChartEl.innerHTML = `<div class="empty-state">Grafik için henüz çalışma kaydı yok.</div>`;
        else {
            const byCourse = {}; let maxMins = 0;
            studyData.sessions.forEach(s => { const k = s.course_name || 'Genel Çalışma'; if (!byCourse[k]) byCourse[k] = { name: k, color: s.course_color || '#6366f1', minutes: 0 }; byCourse[k].minutes += Number(s.duration_minutes); if (byCourse[k].minutes > maxMins) maxMins = byCourse[k].minutes; });
            studyChartEl.innerHTML = Object.values(byCourse).map(item => `<div class="chart-row"><div class="chart-row-top"><span>${escapeHtml(item.name)}</span><span>${item.minutes} dk</span></div><div class="progress-track"><div class="progress-fill" style="width:${maxMins > 0 ? Math.round((item.minutes / maxMins) * 100) : 0}%; background:${item.color};"></div></div></div>`).join('');
        }

        renderStudyHeatmap(studyData.sessions || []);
    } catch (err) { console.error(err); }
}

function renderStudyHeatmap(sessions) {
    const gridEl = document.getElementById('studyHeatmapGrid');
    const summaryEl = document.getElementById('heatmapSummary');
    if (!gridEl) return;

    const minutesByDay = {};
    sessions.forEach(s => {
        const key = new Date(s.study_date).toISOString().split('T')[0];
        minutesByDay[key] = (minutesByDay[key] || 0) + Number(s.duration_minutes || 0);
    });

    const weeks = 16;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dayOfWeek = today.getDay() === 0 ? 6 : today.getDay() - 1;
    const endOfThisWeek = new Date(today);
    endOfThisWeek.setDate(today.getDate() + (6 - dayOfWeek));

    const startDate = new Date(endOfThisWeek);
    startDate.setDate(endOfThisWeek.getDate() - (weeks * 7) + 1);

    let html = '';
    let activeDays = 0;
    let totalMins = 0;

    for (let i = 0; i < weeks * 7; i++) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        const key = d.toISOString().split('T')[0];
        const isFuture = d > today;
        const mins = isFuture ? 0 : (minutesByDay[key] || 0);

        if (mins > 0) {
            activeDays++;
            totalMins += mins;
        }

        let level = 0;
        if (mins > 0 && mins < 30) level = 1;
        else if (mins >= 30 && mins < 60) level = 2;
        else if (mins >= 60 && mins < 120) level = 3;
        else if (mins >= 120) level = 4;

        const labelDate = d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' });
        const title = isFuture ? `${labelDate}` : `${labelDate} — ${mins} dk çalışma`;

        html += `<div class="heatmap-cell level-${level} ${isFuture ? 'future' : ''}" title="${title}"></div>`;
    }

    gridEl.innerHTML = html;

    if (summaryEl) {
        const hours = (totalMins / 60).toFixed(1);
        summaryEl.innerHTML = `Son ${weeks} haftada <strong style="color:var(--text-main);">${activeDays} gün</strong> aktif çalıştın (Toplam <strong style="color:var(--accent-emerald);">${hours} saat</strong>).`;
    }
}

async function loadInsights() {
    try {
        const data = await api.get('/insights');

        const streakEl = document.getElementById('insightsStreakBanner');
        if (streakEl) {
            streakEl.innerHTML = `
                <div class="streak-banner">
                    <div>
                        <div style="font-size:0.8rem; color:var(--text-muted); font-weight:700;">GÜNLÜK ÇALIŞMA SERİSİ (STREAK)</div>
                        <div class="streak-count">${data.streak} Gün</div>
                    </div>
                    <div style="text-align:right;">
                        <div style="font-size:0.82rem; color:var(--text-muted);">Toplam Odak: <strong>${(data.totalMinutes / 60).toFixed(1)} sa</strong></div>
                        <div style="font-size:0.82rem; color:var(--text-muted);">Tamamlanan Ödev: <strong>${data.completedCount}</strong></div>
                    </div>
                </div>
            `;
        }

        const recEl = document.getElementById('insightsRecommendations');
        if (recEl) {
            recEl.innerHTML = (data.recommendations || []).map(r => `
                <div class="rec-item ${r.type}">
                    <strong>${escapeHtml(r.title)}</strong>
                    <span>${escapeHtml(r.text)}</span>
                </div>
            `).join('');
        }

        const prioEl = document.getElementById('insightsPrioritized');
        if (prioEl) {
            prioEl.innerHTML = (!data.prioritizedTasks || data.prioritizedTasks.length === 0)
                ? `<div class="empty-state">Önceliklendirilecek bekleyen ödev yok.</div>`
                : data.prioritizedTasks.map(t => `
                    <div class="assignment-item" style="margin-bottom:8px;">
                        <div class="assignment-left">
                            <div>
                                <div class="assignment-title">${escapeHtml(t.title)}</div>
                                <div class="badges-row">
                                    <span class="priority-score-pill" title="Teslim tarihi ve öncelik seviyesine göre hesaplanan aciliyet skoru">Aciliyet: ${t.priority_score}</span>
                                    <span class="badge" style="background:${t.course_color}25; color:${t.course_color};">${escapeHtml(t.course_name)}</span>
                                    <span class="due-text">${escapeHtml(t.urgency_label)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                `).join('');
        }

        const badgesEl = document.getElementById('insightsBadges');
        if (badgesEl) {
            badgesEl.innerHTML = (data.badges || []).map(b => `
                <div class="achievement-card ${b.unlocked ? 'unlocked' : ''}">
                    <div class="achievement-title">${b.unlocked ? '✓ ' : ''}${escapeHtml(b.title)}</div>
                    <div class="achievement-desc">${escapeHtml(b.desc)}</div>
                </div>
            `).join('');
        }

        const perfEl = document.getElementById('insightsCoursePerf');
        if (perfEl) {
            const top = data.performance?.topCourses || [];
            const weak = data.performance?.needsWorkCourses || [];
            if (top.length === 0 && weak.length === 0) {
                perfEl.innerHTML = `<div class="empty-state">Karşılaştırma için yeterli not yok.</div>`;
            } else {
                perfEl.innerHTML = `
                    <div style="margin-bottom:10px;">
                        <div style="font-size:0.8rem; font-weight:700; color:var(--accent-emerald); margin-bottom:6px;">En Başarılı Dersler</div>
                        ${top.map(c => `<div style="display:flex; justify-content:space-between; font-size:0.86rem; padding:4px 0;"><span>${escapeHtml(c.course_name)}</span><strong>${c.average}</strong></div>`).join('')}
                    </div>
                    ${weak.length > 0 ? `
                    <div>
                        <div style="font-size:0.8rem; font-weight:700; color:var(--danger); margin-bottom:6px;">Geliştirilmesi Gerekenler</div>
                        ${weak.map(c => `<div style="display:flex; justify-content:space-between; font-size:0.86rem; padding:4px 0;"><span>${escapeHtml(c.course_name)}</span><strong>${c.average}</strong></div>`).join('')}
                    </div>` : ''}
                `;
            }
        }

        const termEl = document.getElementById('insightsTermComp');
        if (termEl) {
            const terms = data.performance?.termComparison || [];
            termEl.innerHTML = terms.length === 0
                ? `<div class="empty-state">Dönemsel not verisi yok.</div>`
                : terms.map(t => `
                    <div class="chart-row">
                        <div class="chart-row-top"><span>${escapeHtml(t.term)}</span><span>${t.average} / 100</span></div>
                        <div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, t.average)}%; background:var(--primary);"></div></div>
                    </div>
                `).join('');
        }
    } catch (err) {
        console.error(err);
    }
}

// --- 11. PROFİL & HESAP AYARLARI ---
function updateColorDotsUI(color) {
    selectedAvatarColor = color || '#6366f1';
    document.querySelectorAll('.avatar-color-dot').forEach(dot => {
        dot.classList.toggle('active', dot.getAttribute('data-color').toLowerCase() === selectedAvatarColor.toLowerCase());
    });
}

function loadProfileView() {
    const user = api.getUser();
    if (!user) return;
    pendingAvatarBase64 = user.avatar_url || null;
    selectedAvatarColor = user.avatar_color || '#6366f1';

    document.getElementById('profEmail').value = user.email || '';
    document.getElementById('profFullName').value = user.full_name || '';
    document.getElementById('profLevel').value = user.education_level || 'universite';
    document.getElementById('profSchoolName').value = user.school_name || '';
    document.getElementById('profDepartment').value = user.department || '';
    document.getElementById('profActiveTerm').value = user.active_term || '2026-2027 Güz';
    document.getElementById('profTargetGpa').value = (user.target_gpa !== null && user.target_gpa !== undefined) ? user.target_gpa : '';
    document.getElementById('profPomoFocus').value = user.pomo_focus || 25;
    document.getElementById('profPomoShort').value = user.pomo_short || 5;
    document.getElementById('profPomoLong').value = user.pomo_long || 15;
    document.getElementById('profPomoSound').checked = user.pomo_sound !== false;

    updateColorDotsUI(selectedAvatarColor);
    renderAvatarElement(document.getElementById('profileAvatarPreview'), user, pendingAvatarBase64, selectedAvatarColor);
}

document.querySelectorAll('.avatar-color-dot').forEach(dot => {
    dot.addEventListener('click', () => {
        const color = dot.getAttribute('data-color');
        updateColorDotsUI(color);
        renderAvatarElement(document.getElementById('profileAvatarPreview'), api.getUser(), pendingAvatarBase64, selectedAvatarColor);
    });
});

document.getElementById('avatarFileInput')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
        showToast('Lütfen geçerli bir resim dosyası seçin.', 'warning');
        return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const size = 200;
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            const minSide = Math.min(img.width, img.height);
            const sx = (img.width - minSide) / 2;
            const sy = (img.height - minSide) / 2;
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
            pendingAvatarBase64 = canvas.toDataURL('image/jpeg', 0.82);
            renderAvatarElement(document.getElementById('profileAvatarPreview'), api.getUser(), pendingAvatarBase64, selectedAvatarColor);
            showToast('Fotoğraf önizlemeye yüklendi. Kaydetmeyi unutma!', 'info');
        };
        img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
});

document.getElementById('removeAvatarBtn')?.addEventListener('click', () => {
    pendingAvatarBase64 = null;
    const input = document.getElementById('avatarFileInput');
    if (input) input.value = '';
    renderAvatarElement(document.getElementById('profileAvatarPreview'), api.getUser(), null, selectedAvatarColor);
});

document.getElementById('profileUpdateForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById('profileMsg'), errEl = document.getElementById('profileErr');
    msgEl.style.display = 'none'; errEl.style.display = 'none';
    const targetVal = document.getElementById('profTargetGpa').value.trim();
    const payload = {
        full_name: document.getElementById('profFullName').value,
        education_level: document.getElementById('profLevel').value,
        avatar_url: pendingAvatarBase64,
        avatar_color: selectedAvatarColor,
        school_name: document.getElementById('profSchoolName').value,
        department: document.getElementById('profDepartment').value,
        active_term: document.getElementById('profActiveTerm').value,
        target_gpa: targetVal === '' ? null : Number(targetVal),
        pomo_focus: Number(document.getElementById('profPomoFocus').value) || 25,
        pomo_short: Number(document.getElementById('profPomoShort').value) || 5,
        pomo_long: Number(document.getElementById('profPomoLong').value) || 15,
        pomo_sound: document.getElementById('profPomoSound').checked
    };
    try {
        const res = await api.put('/auth/profile', payload);
        api.setSession(api.getToken(), res.user);
        updateUserUI(res.user);
        updateWelcomeBanner();
        loadCourses();
        loadDashboard();
        msgEl.textContent = res.message;
        msgEl.style.display = 'block';
        showToast('Profil ve ayarların kaydedildi!');
    } catch (err) {
        errEl.textContent = err.message;
        errEl.style.display = 'block';
    }
});

document.getElementById('exportAllDataBtn')?.addEventListener('click', async () => {
    try {
        const [courses, assignments, exams, grades, schedules, study, events, goals] = await Promise.all([
            api.get('/courses'),
            api.get('/assignments'),
            api.get('/exams'),
            api.get('/grades'),
            api.get('/schedules'),
            api.get('/study'),
            api.get('/events'),
            api.get('/goals')
        ]);
        const exportObj = {
            exported_at: new Date().toISOString(),
            user: api.getUser(),
            courses, assignments, exams, grades, schedules, study, events, goals
        };
        const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `odoventa-yedek-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        URL.revokeObjectURL(url);
        showToast('Tüm verilerin JSON olarak indirildi!');
    } catch (err) {
        showToast('Veriler indirilirken hata oluştu: ' + err.message, 'danger');
    }
});

document.getElementById('passwordUpdateForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById('passMsg'), errEl = document.getElementById('passErr');
    msgEl.style.display = 'none'; errEl.style.display = 'none';
    const current_password = document.getElementById('currPass').value, new_password = document.getElementById('newPass').value, confirm_password = document.getElementById('confirmNewPass').value;
    if (new_password !== confirm_password) { errEl.textContent = 'Yeni şifreler birbiriyle eşleşmiyor.'; errEl.style.display = 'block'; return; }
    try {
        const res = await api.put('/auth/password', { current_password, new_password });
        document.getElementById('passwordUpdateForm').reset(); msgEl.textContent = res.message; msgEl.style.display = 'block';
    } catch (err) { errEl.textContent = err.message; errEl.style.display = 'block'; }
});

document.getElementById('deleteAccountForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('deleteAccErr'); errEl.style.display = 'none';
    if (!confirm('Hesabını ve tüm akademik verilerini kalıcı olarak silmek istediğine emin misin? Bu işlem geri alınamaz!')) return;
    try {
        const res = await api.post('/auth/delete-account', { password: document.getElementById('deleteAccPass').value });
        alert(res.message); api.clearSession(); window.location.href = '/index.html';
    } catch (err) { errEl.textContent = err.message; errEl.style.display = 'block'; }
});

async function init() {
    await flushPendingStudySessions();
    restorePomodoroOnLoad();
    await loadCourses();
    await loadDashboard();
    await loadAssignments();
}
init();

// ============================================================
// 1. PWA SERVICE WORKER KAYDI
// ============================================================
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch((err) => {
            console.warn('Service Worker kaydı başarısız:', err);
        });
    });
}

// ============================================================
// 2. TARAYICI BİLDİRİMLERİ (24 Saat Kalan Ödev / Ertesi Günkü Sınav)
// ============================================================
const NOTIF_SENT_KEY = 'odoventa_browser_notif_sent';

async function requestBrowserNotificationPermission() {
    if (!('Notification' in window)) {
        showToast('Tarayıcınız masaüstü bildirimlerini desteklemiyor.', 'warning');
        return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
        showToast('Tarayıcı bildirimleri açıldı!');
        checkAndSendBrowserNotifications(allAssignments, allExams);
    } else {
        showToast('Bildirim izni verilmedi.', 'info');
    }
}

function checkAndSendBrowserNotifications(assignments = [], exams = []) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;

    const todayKey = new Date().toISOString().split('T')[0];
    let sentMap = {};
    try {
        sentMap = JSON.parse(localStorage.getItem(NOTIF_SENT_KEY) || '{}');
    } catch (e) {
        sentMap = {};
    }
    if (sentMap.date !== todayKey) {
        sentMap = { date: todayKey, ids: [] };
    }

    const now = new Date();
    const fireNotif = (key, title, body) => {
        if (sentMap.ids.includes(key)) return;
        try {
            new Notification(title, {
                body,
                icon: '/images/logo.png',
                tag: key
            });
            sentMap.ids.push(key);
        } catch (e) {}
    };

    assignments.forEach((a) => {
        if (a.is_completed) return;
        const diffHours = (new Date(a.due_date) - now) / (1000 * 60 * 60);
        if (diffHours > 0 && diffHours <= 24) {
            fireNotif(
                `assign-${a.id}`,
                'Teslimi Yaklaşan Ödev!',
                `${a.title} (${a.course_name}) için 24 saatten az kaldı.`
            );
        }
    });

    exams.forEach((ex) => {
        const diffDays = getDayDiff(new Date(ex.exam_date), now);
        if (diffDays === 1) {
            fireNotif(
                `exam-${ex.id}`,
                'Yarın Sınavın Var!',
                `${ex.exam_type} — ${ex.course_name}`
            );
        }
    });

    localStorage.setItem(NOTIF_SENT_KEY, JSON.stringify(sentMap));
}

// ============================================================
// 3. HARF NOTU & 4'LÜK SİSTEM (GPA) DÖNÜŞTÜRÜCÜ (ÖZELLEŞTİRİLEBİLİR)
// ============================================================
const CUSTOM_GPA_TABLE_KEY = 'odoventa_custom_gpa_table';

const GPA_PRESETS = {
    standard: [
        { letter: 'AA', min: 90, point: 4.0 },
        { letter: 'BA', min: 85, point: 3.5 },
        { letter: 'BB', min: 80, point: 3.0 },
        { letter: 'CB', min: 75, point: 2.5 },
        { letter: 'CC', min: 70, point: 2.0 },
        { letter: 'DC', min: 65, point: 1.5 },
        { letter: 'DD', min: 60, point: 1.0 },
        { letter: 'FD', min: 50, point: 0.5 },
        { letter: 'FF', min: 0,  point: 0.0 }
    ],
    classic_abc: [
        { letter: 'A', min: 90, point: 4.0 },
        { letter: 'B', min: 80, point: 3.0 },
        { letter: 'C', min: 70, point: 2.0 },
        { letter: 'D', min: 60, point: 1.0 },
        { letter: 'F', min: 0,  point: 0.0 }
    ]
};

let tempScaleDraft = [];

function getActiveGpaTable() {
    try {
        const raw = localStorage.getItem(CUSTOM_GPA_TABLE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed.sort((a, b) => Number(b.min) - Number(a.min));
            }
        }
    } catch (e) {}
    return GPA_PRESETS.standard.map(item => ({ ...item }));
}

function renderScaleEditorRows() {
    const container = document.getElementById('scaleEditorRows');
    if (!container) return;
    container.innerHTML = tempScaleDraft.map((row, idx) => `
        <div class="scale-editor-row">
            <span class="letter-pill">${escapeHtml(row.letter)}</span>
            <input type="number" class="form-control" min="0" max="100" step="1"
                   value="${row.min}" data-idx="${idx}" data-field="min"
                   oninput="updateScaleDraftField(${idx}, 'min', this.value)">
            <input type="number" class="form-control" min="0" max="4" step="0.1"
                   value="${row.point}" data-idx="${idx}" data-field="point"
                   oninput="updateScaleDraftField(${idx}, 'point', this.value)">
        </div>
    `).join('');
}

function openGradingScaleModal() {
    tempScaleDraft = getActiveGpaTable().map(item => ({ ...item }));
    renderScaleEditorRows();
    document.getElementById('gradingScaleModal')?.classList.add('open');
}

function applyGradingPreset(presetKey) {
    const preset = GPA_PRESETS[presetKey];
    if (!preset) return;
    tempScaleDraft = preset.map(item => ({ ...item }));
    renderScaleEditorRows();
    showToast('Şablon yüklendi. Kaydetmeyi unutma!', 'info');
}

function updateScaleDraftField(idx, field, val) {
    if (!tempScaleDraft[idx]) return;
    const num = Number(val);
    tempScaleDraft[idx][field] = isNaN(num) ? 0 : num;
}

function saveCustomGradingScale() {
    const cleaned = tempScaleDraft
        .map(r => ({
            letter: String(r.letter),
            min: Math.max(0, Math.min(100, Number(r.min) || 0)),
            point: Math.max(0, Math.min(4, Number(r.point) || 0))
        }))
        .sort((a, b) => b.min - a.min);

    localStorage.setItem(CUSTOM_GPA_TABLE_KEY, JSON.stringify(cleaned));
    closeModal('gradingScaleModal');
    showToast('Notlandırma sistemi güncellendi!');
    loadGrades();
}

function scoreToLetterAndGpa(score) {
    const table = getActiveGpaTable();
    const num = Number(score);
    return table.find(row => num >= Number(row.min)) || table[table.length - 1];
}

function computeOverall4Gpa(grades) {
    if (!grades || grades.length === 0) return { gpa: null, isWeighted: false };
    const byCourse = {};
    grades.forEach((g) => {
        if (!byCourse[g.course_id]) {
            byCourse[g.course_id] = { wSum: 0, wTotal: 0, ects: g.ects ? Number(g.ects) : 0 };
        }
        byCourse[g.course_id].wSum += Number(g.score) * Number(g.weight);
        byCourse[g.course_id].wTotal += Number(g.weight);
    });

    const coursesArr = Object.values(byCourse)
        .filter((c) => c.wTotal > 0)
        .map((c) => {
            const avg100 = c.wSum / c.wTotal;
            const conv = scoreToLetterAndGpa(avg100);
            return { point: conv.point, ects: c.ects };
        });

    if (coursesArr.length === 0) return { gpa: null, isWeighted: false };

    const totalEcts = coursesArr.reduce((acc, c) => acc + (c.ects > 0 ? c.ects : 0), 0);
    if (totalEcts > 0) {
        const weighted = coursesArr.reduce((acc, c) => acc + (c.ects > 0 ? c.point * c.ects : 0), 0) / totalEcts;
        return { gpa: weighted, isWeighted: true };
    }
    const plain = coursesArr.reduce((acc, c) => acc + c.point, 0) / coursesArr.length;
    return { gpa: plain, isWeighted: false };
}