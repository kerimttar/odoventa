if (!api.getToken()) {
    window.location.href = '/index.html';
}

let allCourses = [];
let allAssignments = [];
let allExams = [];
let allGrades = [];
let allSchedules = [];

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

if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
        const isDark = document.body.classList.toggle('dark-mode');
        localStorage.setItem('odoventa_theme', isDark ? 'dark' : 'light');
        themeToggleBtn.textContent = isDark ? 'Açık Tema' : 'Koyu Tema';
    });
}
applySavedTheme();

const currentUser = api.getUser();
if (currentUser) {
    document.getElementById('sidebarUserName').textContent = currentUser.full_name;
    document.getElementById('sidebarUserLevel').textContent = currentUser.education_level || 'Öğrenci';
}

// --- DİNAMİK KARŞILAMA VE MOTİVASYON ŞERİDİ ---
const tips = [
  'En zor ödevi ilk sıraya koymak günün geri kalanını çok daha rahat geçirmeni sağlar.',
  '25 dakika odaklanıp 5 dakika mola vererek zihnini yormadan çok daha verimli çalışabilirsin.',
  'Tamamladığın her ödevin kutucuğunu işaretlemek motivasyonunu artırabilir.',
  'Son teslim tarihini bekleme. Ödevlerini mümkünse teslim gününden en az bir gün önce tamamla.',
  'Telefonunu çalışma sırasında görüş alanından çıkarmak dikkatinin dağılmasını azaltabilir.',
  'Bir konuyu öğrendikten sonra ertesi gün kısa bir tekrar yapmak bilgilerin kalıcılığını destekler.',
  'Güne başlamadan önce tamamlaman gereken en önemli 3 görevi belirle.',
  'Anlamadığın konuları ertelemek yerine hemen not al ve ilk fırsatta üzerine git.',
  'Uzun saatler çalışmak yerine gerçekten odaklandığın süreyi artırmaya çalış.',
  'Yanlış yaptığın soruları bir kenara kaydet. Bir sonraki tekrarında özellikle onlara odaklan.',
  'Bir konuyu arkadaşına anlatabiliyorsan o konuyu gerçekten anlamaya başlamışsın demektir.',
  'Çalışma masanı düzenli tutmak dikkat dağıtıcı unsurları azaltmana yardımcı olur.',
  'Sınava son gün çalışmak yerine konuları küçük parçalara bölerek günlere yay.',
  'Her çalışma seansının sonunda öğrendiğin 3 önemli bilgiyi not et.',
  'Motivasyonunun gelmesini bekleme. Sadece 10 dakika çalışarak başlangıç yap.',
  'Haftalık çalışma planını önceden hazırlamak zamanını daha kontrollü kullanmanı sağlar.',
  'Bir ödeve başlamadan önce tahmini bitirme süresini belirle ve kendine bir zaman sınırı koy.',
  'Ders çalışırken bildirimleri kapat. Her dikkat bölünmesi yeniden odaklanmanı zorlaştırabilir.',
  'Sadece okuyarak öğrenmeye çalışma. Soru çöz, not çıkar ve öğrendiklerini uygula.',
  'Bir sınavdan düşük not almak başarısız olduğun anlamına gelmez. Eksiklerini keşfetmek için bir fırsattır.',
  'Her gün az da olsa ilerlemek, ara sıra yapılan uzun çalışma seanslarından daha sürdürülebilir olabilir.',
  'Büyük hedeflerini küçük ve ölçülebilir görevlere böl. Böylece nereden başlayacağını bilirsin.',
  'Ders çalışırken anlamadığın bir noktayı geçiştirme. Küçük eksikler zamanla büyük sorunlara dönüşebilir.',
  'Çalışmaya başlamadan önce masanda yalnızca ihtiyacın olan materyalleri bulundur.',
  'Deneme sınavlarında yalnızca netlerine değil, yanlışlarının nedenlerine de odaklan.',
  'Bir işi 10 dakikada bitirebiliyorsan onu daha sonra yapmak için erteleme.',
  'Her ders için ayrı bir not düzeni oluşturmak aradığın bilgilere daha hızlı ulaşmanı sağlar.',
  'Çalışma sırasında kısa yürüyüş molaları vermek zihnini toparlamana yardımcı olabilir.',
  'Öğrendiğin bilgileri kendi örneklerinle ilişkilendirerek daha kolay hatırlayabilirsin.',
  'Bugün planına uyamadın diye bütün haftayı çöpe atma. Yarın kaldığın yerden devam et.',
  'Sınavdan önceki gece uykundan ödün vermek yerine yeterince dinlenmeye öncelik ver.',
  'Zorlandığın derslere daha fazla zaman ayır. Her derse eşit süre ayırmak her zaman doğru strateji değildir.',
  'Ders çalışırken su içmeyi ihmal etme ve uzun süre aynı pozisyonda kalmamaya dikkat et.',
  'Çalışma hedefini tamamladığında kendine küçük bir ödül ver. Bu alışkanlığını sürdürmene yardımcı olabilir.',
  'Çıkmış soruları çözerek sınavlarda karşılaşabileceğin soru tarzlarını tanımaya çalış.',
  'Bir konuyu tekrar ederken önce hatırlamaya çalış, ardından notlarından kontrol et.',
  'Günün en verimli olduğun saatlerini keşfet ve zor derslerini mümkünse o saatlere yerleştir.',
  'Aynı anda birden fazla işle uğraşmak yerine tek bir göreve tamamen odaklan.',
  'Eksiklerini görmekten korkma. Gelişimin nereden başlaması gerektiğini sana onlar gösterir.',
  'Bir projeye başlamadan önce yapılacak işleri küçük adımlara ayır ve sırayla tamamla.',
  'Her hafta kendine kısa bir değerlendirme yap: Neleri tamamladın, neleri erteledin ve neden?',
  'Uzun bir konuyu çalışırken kendi kelimelerinle kısa özetler çıkarmak tekrar sürecini kolaylaştırır.',
  'Başarını başkalarının sonuçlarıyla değil, kendi önceki performansınla karşılaştır.',
  'Çalışma ortamında yeterli ışık ve rahat bir oturma düzeni olmasına dikkat et.',
  'Teslim tarihlerini yalnızca aklında tutma, mutlaka takvimine veya görev listene ekle.',
  'Bir derste zorlanıyorsan farklı bir kaynak veya anlatım yöntemi denemekten çekinme.',
  'Her boş dakikayı ders çalışarak geçirmek zorunda değilsin. Dinlenmek de verimli bir planın parçasıdır.',
  'Bugün öğrendiğin bir bilgiyi birkaç gün sonra yeniden hatırlamaya çalış. Aralıklı tekrar öğrenmeyi destekler.',
  'Küçük ilerlemeleri küçümseme. Büyük başarılar çoğu zaman düzenli atılan küçük adımlarla oluşur.',
];

function updateWelcomeBanner() {
    const user = api.getUser();
    const hour = new Date().getHours();
    let greeting = 'İyi geceler';
    if (hour >= 6 && hour < 12) greeting = 'Günaydın';
    else if (hour >= 12 && hour < 18) greeting = 'İyi günler';
    else if (hour >= 18 && hour < 23) greeting = 'İyi akşamlar';

    const firstName = user ? user.full_name.split(' ')[0] : 'Öğrenci';
    const greetEl = document.getElementById('welcomeGreeting');
    if (greetEl) greetEl.textContent = `${greeting}, ${firstName}!`;
}

let tipIndex = 0;
setInterval(() => {
    const tipEl = document.getElementById('dailyMotivationText');
    if (tipEl) {
        tipIndex = (tipIndex + 1) % tips.length;
        tipEl.textContent = tips[tipIndex];
    }
}, 12000);

updateWelcomeBanner();

document.getElementById('logoutBtn').addEventListener('click', () => {
    api.clearSession();
    window.location.href = '/index.html';
});

// --- SEKME GEÇİŞLERİ ---
document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));

        btn.classList.add('active');
        const targetView = btn.getAttribute('data-view');
        document.getElementById(`view-${targetView}`).classList.add('active');

        if (sidebarCollapsible) sidebarCollapsible.classList.remove('open');

        if (targetView === 'dashboard') loadDashboard();
        if (targetView === 'courses') loadCourses();
        if (targetView === 'assignments') loadAssignments();
        if (targetView === 'exams') loadExams();
        if (targetView === 'grades') loadGrades();
        if (targetView === 'schedule') loadSchedule();
        if (targetView === 'study') loadStudySessions();
        if (targetView === 'calendar') loadCalendar();
        if (targetView === 'analytics') loadAnalytics();
        if (targetView === 'profile') loadProfileView();
    });
});

// --- MODAL KAPATMA (Buton + Dışarı Tıklama + ESC Tuşu) ---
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
    }
});

function toDatetimeLocalInput(dateStr) {
    return dateStr.slice(0, 16);
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleString('tr-TR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'UTC'
    });
}

function formatShortDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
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

    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const examDayStart = new Date(examDate.getFullYear(), examDate.getMonth(), examDate.getDate());
    const diffDays = Math.round((examDayStart - todayStart) / (1000 * 60 * 60 * 24));

    return diffDays > 0 ? `${diffDays} gün kaldı` : 'Bugün!';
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
                        ${getPriorityBadge(item.priority)}
                        <span class="due-text ${isOverdue ? 'overdue' : ''}">
                            ${isOverdue ? 'Gecikti: ' : 'Son Teslim: '}${formatDate(item.due_date)}
                        </span>
                    </div>
                </div>
            </div>
            ${showActions ? `
                <div style="display: flex; gap: 6px;">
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
        const [data, exams, schedules, courses] = await Promise.all([
            api.get('/dashboard'),
            api.get('/exams'),
            api.get('/schedules'),
            api.get('/courses')
        ]);

        allCourses = courses;
        allSchedules = schedules;

        document.getElementById('statTotalCourses').textContent = data.stats.totalCourses;
        document.getElementById('statPending').textContent = data.stats.pendingAssignments;
        document.getElementById('statCompleted').textContent = data.stats.completedAssignments;
        document.getElementById('statOverdue').textContent = data.stats.overdueAssignments;

        // Devamsızlık Uyarıları (Sınırına 1 kala sarı, ulaştı/geçti kırmızı)
        const alertBox = document.getElementById('dashAbsenceAlerts');
        if (alertBox) {
            if (isUniversityUser()) {
                const alerts = courses.filter(c => {
                    if (c.max_absences === null || c.max_absences === undefined || c.max_absences === '') return false;
                    const max = Number(c.max_absences);
                    const used = Number(c.total_absences || 0);
                    return used >= max - 1 && max >= 0 && used > 0;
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
                        const msg = isDanger
                            ? `Devamsızlık sınırına ulaştın/aştın! (${used} / ${max})`
                            : `Devamsızlık sınırına sadece 1 hakkın kaldı! (${used} / ${max})`;

                        return `
                            <div style="background:${bg}; border:1px solid ${border}; color:${color}; padding:10px 14px; border-radius:10px; font-size:0.88rem; font-weight:600; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                                <span><strong>${escapeHtml(c.course_name)}:</strong> ${msg}</span>
                                <button type="button" class="btn btn-outline btn-sm" style="padding:2px 8px; font-size:0.75rem;" onclick="document.querySelector('.nav-item[data-view=courses]').click()">Derslere Git</button>
                            </div>
                        `;
                    }).join('');
                } else {
                    alertBox.style.display = 'none';
                    alertBox.innerHTML = '';
                }
            } else {
                alertBox.style.display = 'none';
                alertBox.innerHTML = '';
            }
        }

        // Bugünün Dersleri
        const todayScheduleEl = document.getElementById('dashTodayScheduleList');
        if (todayScheduleEl) {
            const jsDay = new Date().getDay(); // 0=Pazar, 1=Pzt ... 6=Cmt
            const dbDay = jsDay === 0 ? 7 : jsDay;
            const todaySlots = schedules
                .filter(s => Number(s.day_of_week) === dbDay)
                .sort((a, b) => a.start_time.localeCompare(b.start_time));

            if (todaySlots.length === 0) {
                todayScheduleEl.innerHTML = `<div class="empty-state">Bugün programında ders yok, keyfine bak veya çalışma seansı başlat!</div>`;
            } else {
                todayScheduleEl.innerHTML = todaySlots.map(slot => `
                    <div class="assignment-item" style="border-left: 4px solid ${slot.course_color};">
                        <div class="assignment-left">
                            <div>
                                <div class="assignment-title">${escapeHtml(slot.course_name)}</div>
                                <div class="badges-row">
                                    <span class="badge" style="background: ${slot.course_color}25; color: ${slot.course_color};">
                                        ${slot.start_time.slice(0, 5)} - ${slot.end_time.slice(0, 5)}
                                    </span>
                                    ${slot.classroom ? `<span class="due-text">${escapeHtml(slot.classroom)}</span>` : ''}
                                </div>
                            </div>
                        </div>
                    </div>
                `).join('');
            }
        }

        // Yaklaşan Sınavlar
        const now = new Date();
        const upcomingExams = exams.filter(ex => new Date(ex.exam_date) >= now).slice(0, 4);
        const dashExamsEl = document.getElementById('dashExamsList');
        if (dashExamsEl) {
            if (upcomingExams.length === 0) {
                dashExamsEl.innerHTML = `<div class="empty-state">Yaklaşan sınav bulunmuyor.</div>`;
            } else {
                dashExamsEl.innerHTML = upcomingExams.map(ex => {
                    const countdownText = getExamCountdownText(ex.exam_date, now);
                    const courseLabel = ex.course_code ? `${ex.course_code} - ${ex.course_name}` : ex.course_name;
                    return `
                        <div class="assignment-item">
                            <div class="assignment-left">
                                <div>
                                    <div class="assignment-title">${escapeHtml(ex.exam_type)} — ${escapeHtml(courseLabel)}</div>
                                    <div class="badges-row">
                                        <span class="badge" style="background: ${ex.course_color}25; color: ${ex.course_color};">
                                            ${formatDate(ex.exam_date)}
                                        </span>
                                        <span class="countdown-pill">${countdownText}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');
            }
        }

        renderList('dashUpcomingList', data.upcoming, 'Yaklaşan ödev bulunmuyor.');
        renderList('dashOverdueList', data.overdue, 'Gecikmiş ödev yok, harika!');
        renderList('dashRecentList', data.recent, 'Henüz ödev eklenmemiş.');
    } catch (err) {
        console.error(err);
    }
}

function renderList(containerId, items, emptyMessage) {
    const container = document.getElementById(containerId);
    if (!items || items.length === 0) {
        container.innerHTML = `<div class="empty-state">${emptyMessage}</div>`;
        return;
    }
    container.innerHTML = items.map(item => renderAssignmentCard(item, false)).join('');
}

// --- 2. DERSLER & DEVAMSIZLIK TAKİBİ ---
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
                if (hasLimit && max > 0) {
                    statusText = `${used} / ${max}`;
                    if (used >= max) statusColor = 'var(--danger)';
                    else if (used === max - 1) statusColor = 'var(--warning, #f59e0b)';
                    else statusColor = 'var(--accent-emerald, #10b981)';
                } else if (hasLimit && max === 0) {
                    statusText = `${used} / 0`;
                    statusColor = used > 0 ? 'var(--danger)' : 'var(--accent-emerald, #10b981)';
                }

                const datesHtml = dates.length > 0
                    ? `<div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:8px;">
                        ${dates.map(ab => `
                            <span class="badge" style="background: rgba(239,68,68,0.12); color: var(--danger); display:inline-flex; align-items:center; gap:4px;" title="${escapeHtml(ab.notes || '')}">
                                ${formatShortDate(ab.absence_date)}
                                <button type="button" onclick="deleteAbsence(${ab.id})" style="border:none; background:none; color:inherit; cursor:pointer; font-weight:700; padding:0 2px;">&times;</button>
                            </span>
                        `).join('')}
                       </div>`
                    : `<div style="font-size:0.78rem; color:var(--text-muted); margin-top:6px;">Devamsızlık kaydı yok</div>`;

                absenceHtml = `
                    <div style="margin-top:12px; padding-top:10px; border-top:1px solid rgba(148,163,184,0.2);">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                            <div style="font-size:0.84rem; font-weight:600;">
                                Devamsızlık: <span style="color:${statusColor};">${hasLimit ? statusText : used}</span>
                                ${!hasLimit ? `<span style="font-size:0.75rem; color:var(--text-muted); font-weight:400;">(${statusText})</span>` : ''}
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
                        <div class="course-meta">
                            Toplam ${c.total_assignments} ödev • ${c.pending_assignments} bekliyor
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

function updateCourseSelects() {
    const optionsHtml = allCourses.map(c => {
        const label = c.course_code ? `${c.course_code} - ${c.course_name}` : c.course_name;
        return `<option value="${c.id}">${escapeHtml(label)}</option>`;
    }).join('');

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
        alert('Bu işlem için önce en az bir ders eklemelisin.');
        openCourseModal();
        return false;
    }
    return true;
}

function openCourseModal(course = null) {
    document.getElementById('courseForm').reset();
    const absGroup = document.getElementById('courseMaxAbsenceGroup');
    if (absGroup) {
        absGroup.style.display = isUniversityUser() ? 'block' : 'none';
    }

    if (course) {
        document.getElementById('courseModalTitle').textContent = 'Dersi Düzenle';
        document.getElementById('courseId').value = course.id;
        document.getElementById('courseCode').value = course.course_code || '';
        document.getElementById('courseName').value = course.course_name;
        document.getElementById('courseColor').value = course.color || '#6366f1';
        const maxEl = document.getElementById('courseMaxAbsences');
        if (maxEl) maxEl.value = (course.max_absences !== null && course.max_absences !== undefined) ? course.max_absences : '';
    } else {
        document.getElementById('courseModalTitle').textContent = 'Yeni Ders Ekle';
        document.getElementById('courseId').value = '';
        document.getElementById('courseColor').value = '#6366f1';
        const maxEl = document.getElementById('courseMaxAbsences');
        if (maxEl) maxEl.value = '';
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
    const maxAbsInput = document.getElementById('courseMaxAbsences');
    const maxVal = maxAbsInput ? maxAbsInput.value.trim() : '';

    const payload = {
        course_code: document.getElementById('courseCode').value,
        course_name: document.getElementById('courseName').value,
        color: document.getElementById('courseColor').value,
        max_absences: maxVal === '' ? null : Number(maxVal)
    };

    try {
        if (id) await api.put(`/courses/${id}`, payload);
        else await api.post('/courses', payload);
        closeModal('courseModal');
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
        await loadCourses();
        loadDashboard();
    } catch (err) {
        alert(err.message);
    }
}

// --- DEVAMSIZLIK İŞLEMLERİ ---
function openAbsenceModal(courseId) {
    document.getElementById('absenceForm').reset();
    document.getElementById('absenceCourseId').value = courseId;
    document.getElementById('absenceDate').value = new Date().toISOString().split('T')[0];
    document.getElementById('absenceModal').classList.add('open');
}

document.getElementById('absenceForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        course_id: document.getElementById('absenceCourseId').value,
        absence_date: document.getElementById('absenceDate').value,
        notes: document.getElementById('absenceNotes').value
    };

    try {
        await api.post('/absences', payload);
        closeModal('absenceModal');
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

// --- 3. ÖDEVLER ---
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

        if (allAssignments.length === 0) {
            container.innerHTML = `<div class="empty-state">Kriterlere uygun ödev bulunamadı.</div>`;
            return;
        }
        container.innerHTML = allAssignments.map(a => renderAssignmentCard(a, true)).join('');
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
        document.getElementById('assignDueDate').value = toDatetimeLocalInput(assignment.due_date);
        document.getElementById('assignPriority').value = assignment.priority;
    } else {
        document.getElementById('assignmentModalTitle').textContent = 'Yeni Ödev Ekle';
        document.getElementById('assignmentId').value = '';
    }
    document.getElementById('assignmentModal').classList.add('open');
}

function editAssignment(id) {
    const assignment = allAssignments.find(a => a.id === id);
    if (assignment) openAssignmentModal(assignment);
}

document.getElementById('assignmentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('assignmentId').value;
    const payload = {
        course_id: document.getElementById('assignCourse').value,
        title: document.getElementById('assignTitle').value,
        description: document.getElementById('assignDesc').value,
        due_date: document.getElementById('assignDueDate').value,
        priority: document.getElementById('assignPriority').value
    };

    try {
        if (id) await api.put(`/assignments/${id}`, payload);
        else await api.post('/assignments', payload);
        closeModal('assignmentModal');
        loadDashboard();
        loadAssignments();
        loadCourses();
    } catch (err) {
        alert(err.message);
    }
});

async function toggleAssignment(id) {
    try {
        await api.patch(`/assignments/${id}/toggle`);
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
    const exam = allExams.find(ex => ex.id === id);
    if (exam) openExamModal(exam);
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
        container.innerHTML = allExams.map(ex => {
            const countdownText = getExamCountdownText(ex.exam_date, now);
            const courseLabel = ex.course_code ? `${ex.course_code} - ${ex.course_name}` : ex.course_name;

            return `
                <div class="assignment-item">
                    <div class="assignment-left">
                        <div>
                            <div class="assignment-title">${escapeHtml(ex.exam_type)} — ${escapeHtml(courseLabel)}</div>
                            ${ex.notes ? `<div class="assignment-desc">${escapeHtml(ex.notes)}</div>` : ''}
                            <div class="badges-row">
                                <span class="badge" style="background: ${ex.course_color}25; color: ${ex.course_color};">
                                    ${formatDate(ex.exam_date)}
                                </span>
                                <span class="countdown-pill">${countdownText}</span>
                            </div>
                        </div>
                    </div>
                    <div style="display: flex; gap: 6px;">
                        <button class="btn btn-outline btn-sm" onclick="editExam(${ex.id})">Düzenle</button>
                        <button class="btn btn-danger-ghost btn-sm" onclick="deleteExam(${ex.id})">Sil</button>
                    </div>
                </div>
            `;
        }).join('');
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
        loadExams();
        loadDashboard();
    } catch (err) {
        alert(err.message);
    }
});

async function deleteExam(id) {
    if (!confirm('Bu sınavı silmek istiyor musun?')) return;
    try {
        await api.delete(`/exams/${id}`);
        loadExams();
        loadDashboard();
    } catch (err) {
        alert(err.message);
    }
}

// --- 5. NOT TAKİBİ, DÜZENLEME & ORTALAMA SİMÜLATÖRÜ ---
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
    const grade = allGrades.find(g => g.id === id);
    if (grade) openGradeModal(grade);
}

function calcTargetScore(courseId, earnedWeighted, remainingWeight) {
    const targetInput = document.getElementById(`targetAvg_${courseId}`);
    const outEl = document.getElementById(`targetRes_${courseId}`);
    const target = Number(targetInput.value);

    if (isNaN(target) || target < 0 || target > 100) {
        outEl.textContent = '0 - 100 arası hedef girin.';
        return;
    }

    const needed = ((target * 100) - earnedWeighted) / remainingWeight;
    if (needed <= 0) {
        outEl.innerHTML = `<strong style="color: var(--accent-emerald);">Hedefi şimdiden garantiledin!</strong>`;
    } else if (needed > 100) {
        outEl.innerHTML = `<strong style="color: var(--danger);">Gereken: ${needed.toFixed(1)} (100 üzeri)</strong>`;
    } else {
        outEl.innerHTML = `Kalan %${remainingWeight} için gereken not: <strong style="color: var(--primary);">${needed.toFixed(2)}</strong>`;
    }
}

async function loadGrades() {
    try {
        allGrades = await api.get('/grades');
        const container = document.getElementById('gradesContainer');

        if (allGrades.length === 0) {
            container.innerHTML = `<div class="empty-state">Henüz not girişi yapmadın.</div>`;
            return;
        }

        const grouped = {};
        allGrades.forEach(g => {
            if (!grouped[g.course_id]) {
                grouped[g.course_id] = {
                    course_id: g.course_id,
                    course_name: g.course_name,
                    course_code: g.course_code,
                    color: g.course_color,
                    items: []
                };
            }
            grouped[g.course_id].items.push(g);
        });

        container.innerHTML = Object.values(grouped).map(group => {
            let weightedSum = 0;
            let totalWeight = 0;

            group.items.forEach(item => {
                weightedSum += Number(item.score) * Number(item.weight);
                totalWeight += Number(item.weight);
            });

            const average = totalWeight > 0 ? (weightedSum / totalWeight).toFixed(2) : '0.00';
            const title = group.course_code ? `${group.course_code} - ${group.course_name}` : group.course_name;
            const remainingWeight = 100 - totalWeight;

            let simulatorHtml = '';
            if (remainingWeight > 0) {
                const defaultNeeded = Math.max(0, ((60 * 100) - weightedSum) / remainingWeight).toFixed(2);
                simulatorHtml = `
                    <div class="grade-sim-box">
                        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                            <strong>Hedef Ortalama:</strong>
                            <input type="number" id="targetAvg_${group.course_id}" value="60" min="0" max="100"
                                class="form-control" style="width: 78px; padding: 5px 8px;"
                                oninput="calcTargetScore(${group.course_id}, ${weightedSum}, ${remainingWeight})">
                        </div>
                        <div id="targetRes_${group.course_id}">
                            Kalan %${remainingWeight} için gereken not: <strong style="color: var(--primary);">${defaultNeeded}</strong>
                        </div>
                    </div>
                `;
            }

            return `
                <div class="grade-course-card" style="border-top: 5px solid ${group.color};">
                    <div class="grade-header">
                        <h3 class="panel-title">${escapeHtml(title)}</h3>
                        <span class="avg-pill">Ağırlıklı Ortalama: ${average} (Toplam Etki: %${totalWeight})</span>
                    </div>
                    ${group.items.map(item => `
                        <div class="grade-row">
                            <div>
                                <strong>${escapeHtml(item.title)}</strong>
                                <span style="color: var(--text-muted); font-size: 0.85rem; margin-left: 8px;">(Etki: %${Number(item.weight)})</span>
                            </div>
                            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                                <span class="badge" style="background: rgba(99, 102, 241, 0.14); color: var(--primary); font-size: 0.9rem;">
                                    ${Number(item.score)} Puan
                                </span>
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
        loadGrades();
    } catch (err) {
        alert(err.message);
    }
});

async function deleteGrade(id) {
    if (!confirm('Bu notu silmek istiyor musun?')) return;
    try {
        await api.delete(`/grades/${id}`);
        loadGrades();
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
        { id: 1, name: 'Pazartesi' },
        { id: 2, name: 'Salı' },
        { id: 3, name: 'Çarşamba' },
        { id: 4, name: 'Perşembe' },
        { id: 5, name: 'Cuma' },
        { id: 6, name: 'Cumartesi' },
        { id: 7, name: 'Pazar' }
    ];

    try {
        allSchedules = await api.get('/schedules');
        const grid = document.getElementById('scheduleGrid');

        grid.innerHTML = days.map(day => {
            const dayItems = allSchedules.filter(i => i.day_of_week === day.id);
            return `
                <div class="day-column">
                    <div class="day-header">${day.name}</div>
                    ${dayItems.length === 0
                        ? `<div style="font-size: 0.82rem; color: var(--text-muted);">Ders yok</div>`
                        : dayItems.map(slot => `
                            <div class="schedule-slot" style="border-left-color: ${slot.course_color};">
                                <div>
                                    <div style="font-weight: 700; font-size: 0.9rem;">${escapeHtml(slot.course_name)}</div>
                                    <div style="font-size: 0.8rem; color: var(--text-muted);">
                                        ${slot.start_time.slice(0, 5)} - ${slot.end_time.slice(0, 5)}
                                        ${slot.classroom ? `• ${escapeHtml(slot.classroom)}` : ''}
                                    </div>
                                </div>
                                <div class="no-print" style="display: flex; gap: 4px; align-items: center;">
                                    <button class="btn btn-outline btn-sm" style="padding: 2px 6px; font-size: 0.72rem;" onclick="editSchedule(${slot.id})">Düzenle</button>
                                    <button class="btn btn-danger-ghost btn-sm" style="padding: 2px 6px;" onclick="deleteSchedule(${slot.id})">&times;</button>
                                </div>
                            </div>
                        `).join('')
                    }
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

    if (end_time <= start_time) {
        alert('Bitiş saati başlangıç saatinden sonra olmalıdır.');
        return;
    }

    const payload = {
        course_id: document.getElementById('schedCourse').value,
        day_of_week: document.getElementById('schedDay').value,
        start_time,
        end_time,
        classroom: document.getElementById('schedRoom').value
    };

    try {
        if (id) await api.put(`/schedules/${id}`, payload);
        else await api.post('/schedules', payload);
        closeModal('scheduleModal');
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

// --- 7. ÇALIŞMA SÜRESİ & KALICI POMODORO ZAMANLAYICISI ---
let pomoTotalSeconds = 25 * 60;
let pomoRemainingSeconds = 25 * 60;
let pomoInterval = null;
let pomoEndTimestamp = null;
let pomoCurrentLabel = 'Odaklanma';
const POMO_STORAGE_KEY = 'odoventa_pomo_state';
const PENDING_STUDY_KEY = 'odoventa_pending_study';

function savePomoState(isRunning) {
    localStorage.setItem(POMO_STORAGE_KEY, JSON.stringify({
        totalSeconds: pomoTotalSeconds,
        remainingSeconds: pomoRemainingSeconds,
        label: pomoCurrentLabel,
        isRunning,
        endTimestamp: isRunning ? pomoEndTimestamp : null
    }));
}

function clearPomoState() {
    localStorage.removeItem(POMO_STORAGE_KEY);
    document.title = 'Odoventa | Kontrol Paneli';
}

function updatePomodoroDisplay() {
    const mins = Math.floor(pomoRemainingSeconds / 60);
    const secs = pomoRemainingSeconds % 60;
    const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    const display = document.getElementById('pomoDisplay');
    if (display) display.textContent = formatted;

    if (pomoInterval) {
        document.title = `${formatted} - ${pomoCurrentLabel} | Odoventa`;
    } else {
        document.title = 'Odoventa | Kontrol Paneli';
    }
}

function setPomodoroMode(minutes, label, btnEl) {
    clearInterval(pomoInterval);
    pomoInterval = null;
    pomoEndTimestamp = null;
    pomoTotalSeconds = minutes * 60;
    pomoRemainingSeconds = minutes * 60;
    pomoCurrentLabel = label;
    clearPomoState();

    document.querySelectorAll('.pomo-mode-btn').forEach(b => b.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');

    document.getElementById('pomoStartBtn').textContent = 'Başlat';
    document.getElementById('pomoStatusText').textContent = `${label} Oturumu Hazır`;
    updatePomodoroDisplay();
}

function playBeep() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
    } catch (e) {}
}

function startPomodoroTicker() {
    const btn = document.getElementById('pomoStartBtn');
    const statusEl = document.getElementById('pomoStatusText');
    btn.textContent = 'Duraklat';
    statusEl.textContent = `${pomoCurrentLabel} Devam Ediyor...`;
    pomoEndTimestamp = Date.now() + (pomoRemainingSeconds * 1000);
    savePomoState(true);

    pomoInterval = setInterval(async () => {
        const left = Math.max(0, Math.ceil((pomoEndTimestamp - Date.now()) / 1000));
        pomoRemainingSeconds = left;
        updatePomodoroDisplay();

        if (left <= 0) {
            clearInterval(pomoInterval);
            pomoInterval = null;
            pomoEndTimestamp = null;
            clearPomoState();
            btn.textContent = 'Başlat';
            statusEl.textContent = `${pomoCurrentLabel} Tamamlandı!`;
            playBeep();

            if (pomoCurrentLabel === 'Odaklanma') {
                const completedMinutes = Math.round(pomoTotalSeconds / 60);
                await recordPomodoroMinutes(completedMinutes);
                alert(`Tebrikler! ${completedMinutes} dakikalık odaklanma oturumu tamamlandı ve kaydedildi.`);
            } else {
                alert('Mola süresi doldu! Yeni odak oturumuna başlayabilirsin.');
            }
            resetPomodoro();
        }
    }, 1000);
}

function togglePomodoro() {
    const btn = document.getElementById('pomoStartBtn');
    const statusEl = document.getElementById('pomoStatusText');

    if (pomoInterval) {
        clearInterval(pomoInterval);
        pomoInterval = null;
        pomoEndTimestamp = null;
        savePomoState(false);
        btn.textContent = 'Devam Et';
        statusEl.textContent = `${pomoCurrentLabel} Duraklatıldı`;
        updatePomodoroDisplay();
        return;
    }

    startPomodoroTicker();
}

function resetPomodoro() {
    clearInterval(pomoInterval);
    pomoInterval = null;
    pomoEndTimestamp = null;
    clearPomoState();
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
        pomoTotalSeconds = st.totalSeconds || 1500;
        pomoCurrentLabel = st.label || 'Odaklanma';

        document.querySelectorAll('.pomo-mode-btn').forEach(b => {
            b.classList.toggle('active', Number(b.getAttribute('data-mins')) === Math.round(pomoTotalSeconds / 60));
        });

        if (st.isRunning && st.endTimestamp) {
            const left = Math.ceil((st.endTimestamp - Date.now()) / 1000);
            if (left > 0) {
                pomoRemainingSeconds = left;
                updatePomodoroDisplay();
                startPomodoroTicker();
            } else {
                clearPomoState();
                pomoRemainingSeconds = pomoTotalSeconds;
                updatePomodoroDisplay();
            }
        } else {
            pomoRemainingSeconds = st.remainingSeconds || pomoTotalSeconds;
            document.getElementById('pomoStartBtn').textContent = 'Devam Et';
            document.getElementById('pomoStatusText').textContent = `${pomoCurrentLabel} Duraklatıldı`;
            updatePomodoroDisplay();
        }
    } catch (e) {
        clearPomoState();
    }
}

async function saveCurrentPomodoro() {
    const elapsedMinutes = Math.round((pomoTotalSeconds - pomoRemainingSeconds) / 60);
    if (elapsedMinutes < 1) {
        alert('Kaydedebilmek için en az 1 dakika çalışmış olmalısın.');
        return;
    }
    await recordPomodoroMinutes(elapsedMinutes);
    alert(`${elapsedMinutes} dakikalık çalışma süren kaydedildi!`);
    resetPomodoro();
}

async function recordPomodoroMinutes(minutes) {
    const courseId = document.getElementById('pomoCourseSelect').value || null;
    const customNote = document.getElementById('pomoNoteInput').value.trim();
    const payload = {
        course_id: courseId,
        duration_minutes: minutes,
        notes: customNote || `Pomodoro (${minutes} dk)`
    };

    try {
        await api.post('/study', payload);
        loadStudySessions();
    } catch (err) {
        const pending = JSON.parse(localStorage.getItem(PENDING_STUDY_KEY) || '[]');
        pending.push(payload);
        localStorage.setItem(PENDING_STUDY_KEY, JSON.stringify(pending));
    }
}

async function flushPendingStudySessions() {
    const raw = localStorage.getItem(PENDING_STUDY_KEY);
    if (!raw) return;

    let pending = [];
    try {
        pending = JSON.parse(raw);
    } catch (e) {
        localStorage.removeItem(PENDING_STUDY_KEY);
        return;
    }
    if (!Array.isArray(pending) || pending.length === 0) return;

    const remaining = [];
    for (const item of pending) {
        try {
            await api.post('/study', item);
        } catch (e) {
            remaining.push(item);
        }
    }

    if (remaining.length > 0) {
        localStorage.setItem(PENDING_STUDY_KEY, JSON.stringify(remaining));
    } else {
        localStorage.removeItem(PENDING_STUDY_KEY);
    }
}

function openStudyModal() {
    document.getElementById('studyForm').reset();
    document.getElementById('studyDate').value = new Date().toISOString().split('T')[0];
    document.getElementById('studyModal').classList.add('open');
}

async function loadStudySessions() {
    try {
        const data = await api.get('/study');
        document.getElementById('studyTodayVal').textContent = `${data.summary.today_minutes} dk`;
        document.getElementById('studyWeekVal').textContent = `${data.summary.week_minutes} dk`;
        const totalHours = (data.summary.total_minutes / 60).toFixed(1);
        document.getElementById('studyTotalVal').textContent = `${totalHours} sa`;

        const container = document.getElementById('studySessionsList');
        if (data.sessions.length === 0) {
            container.innerHTML = `<div class="empty-state">Henüz çalışma kaydı eklemedin.</div>`;
            return;
        }

        container.innerHTML = data.sessions.map(s => {
            const courseName = s.course_name || 'Genel Çalışma';
            const color = s.course_color || '#6366f1';
            const dateStr = new Date(s.study_date).toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' });

            return `
                <div class="assignment-item">
                    <div class="assignment-left">
                        <div>
                            <div class="assignment-title">${escapeHtml(courseName)} — ${s.duration_minutes} dakika</div>
                            ${s.notes ? `<div class="assignment-desc">${escapeHtml(s.notes)}</div>` : ''}
                            <div class="badges-row">
                                <span class="badge" style="background: ${color}25; color: ${color};">${dateStr}</span>
                            </div>
                        </div>
                    </div>
                    <button class="btn btn-danger-ghost btn-sm" onclick="deleteStudy(${s.id})">Sil</button>
                </div>
            `;
        }).join('');
    } catch (err) {
        console.error(err);
    }
}

document.getElementById('studyForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
        await api.post('/study', {
            course_id: document.getElementById('studyCourse').value || null,
            duration_minutes: document.getElementById('studyMinutes').value,
            study_date: document.getElementById('studyDate').value,
            notes: document.getElementById('studyNotes').value
        });
        closeModal('studyModal');
        loadStudySessions();
    } catch (err) {
        alert(err.message);
    }
});

async function deleteStudy(id) {
    try {
        await api.delete(`/study/${id}`);
        loadStudySessions();
    } catch (err) {
        alert(err.message);
    }
}

// --- 8. AYLIK TAKVİM & .ICS DIŞA AKTARMA ---
let calCurrentDate = new Date();

function changeCalendarMonth(delta) {
    calCurrentDate.setMonth(calCurrentDate.getMonth() + delta);
    loadCalendar();
}

function resetCalendarMonth() {
    calCurrentDate = new Date();
    loadCalendar();
}

async function exportCalendarICS() {
    try {
        const [assignments, exams] = await Promise.all([
            api.get('/assignments'),
            api.get('/exams')
        ]);

        const toICSDate = (dateInput) => {
            const d = new Date(dateInput);
            return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
        };

        let ics = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Odoventa//Akademik Takvim//TR'
        ];

        assignments.forEach(a => {
            ics.push(
                'BEGIN:VEVENT',
                `UID:assign-${a.id}@odoventa`,
                `DTSTAMP:${toICSDate(new Date())}`,
                `DTSTART:${toICSDate(a.due_date)}`,
                `SUMMARY:Ödev: ${a.title} (${a.course_name})`,
                `DESCRIPTION:${(a.description || '').replace(/\n/g, ' ')}`,
                'END:VEVENT'
            );
        });

        exams.forEach(ex => {
            ics.push(
                'BEGIN:VEVENT',
                `UID:exam-${ex.id}@odoventa`,
                `DTSTAMP:${toICSDate(new Date())}`,
                `DTSTART:${toICSDate(ex.exam_date)}`,
                `SUMMARY:Sınav: ${ex.exam_type} - ${ex.course_name}`,
                `DESCRIPTION:${(ex.notes || '').replace(/\n/g, ' ')}`,
                'END:VEVENT'
            );
        });

        ics.push('END:VCALENDAR');

        const blob = new Blob([ics.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'odoventa-akademik-takvim.ics';
        link.click();
        URL.revokeObjectURL(url);
    } catch (err) {
        alert('Takvim dışa aktarılırken hata oluştu: ' + err.message);
    }
}

async function loadCalendar() {
    const year = calCurrentDate.getFullYear();
    const month = calCurrentDate.getMonth();
    const monthNames = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    document.getElementById('calendarMonthTitle').textContent = `${monthNames[month]} ${year}`;

    try {
        const [assignments, exams] = await Promise.all([
            api.get('/assignments'),
            api.get('/exams')
        ]);

        const events = [];
        assignments.forEach(a => {
            const d = new Date(a.due_date);
            events.push({
                year: d.getFullYear(),
                month: d.getMonth(),
                day: d.getDate(),
                label: `Ödev: ${a.title}`,
                color: a.course_color || '#6366f1'
            });
        });

        exams.forEach(ex => {
            const d = new Date(ex.exam_date);
            events.push({
                year: d.getFullYear(),
                month: d.getMonth(),
                day: d.getDate(),
                label: `Sınav: ${ex.exam_type} (${ex.course_name})`,
                color: '#e11d48'
            });
        });

        const dayHeaders = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
        let html = dayHeaders.map(d => `<div class="cal-day-name">${d}</div>`).join('');

        const firstDayRaw = new Date(year, month, 1).getDay();
        const startOffset = firstDayRaw === 0 ? 6 : firstDayRaw - 1;
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const today = new Date();

        for (let i = 0; i < startOffset; i++) {
            html += `<div class="cal-cell empty"></div>`;
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const isToday = today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
            const dayEvents = events.filter(ev => ev.year === year && ev.month === month && ev.day === day);

            html += `
                <div class="cal-cell ${isToday ? 'today' : ''}">
                    <div class="cal-date-num">${day}</div>
                    ${dayEvents.map(ev => `
                        <div class="cal-event-pill" style="background: ${ev.color};" title="${escapeHtml(ev.label)}">
                            ${escapeHtml(ev.label)}
                        </div>
                    `).join('')}
                </div>
            `;
        }

        document.getElementById('calendarGrid').innerHTML = html;
    } catch (err) {
        console.error(err);
    }
}

// --- 9. GÖRSEL İLERLEME & BAŞARI GRAFİKLERİ ---
async function loadAnalytics() {
    try {
        const [dashData, grades, studyData] = await Promise.all([
            api.get('/dashboard'),
            api.get('/grades'),
            api.get('/study')
        ]);

        const total = dashData.stats.pendingAssignments + dashData.stats.completedAssignments;
        const pct = total > 0 ? Math.round((dashData.stats.completedAssignments / total) * 100) : 0;

        document.getElementById('analyticsCompletionBox').innerHTML = `
            <div style="font-size: 2.4rem; font-weight: 800; color: var(--accent-emerald); margin-bottom: 6px;">%${pct}</div>
            <p style="font-size: 0.88rem; color: var(--text-muted); margin-bottom: 14px;">
                Toplam ${total} ödevden ${dashData.stats.completedAssignments} tanesini tamamladın.
            </p>
            <div class="progress-track">
                <div class="progress-fill" style="width: ${pct}%; background: linear-gradient(90deg, #10b981, #06b6d4);"></div>
            </div>
        `;

        const gradesChartEl = document.getElementById('analyticsGradesChart');
        if (grades.length === 0) {
            gradesChartEl.innerHTML = `<div class="empty-state">Grafik için henüz not girilmemiş.</div>`;
        } else {
            const grouped = {};
            grades.forEach(g => {
                if (!grouped[g.course_id]) {
                    grouped[g.course_id] = { name: g.course_name, color: g.course_color, wSum: 0, wTotal: 0 };
                }
                grouped[g.course_id].wSum += Number(g.score) * Number(g.weight);
                grouped[g.course_id].wTotal += Number(g.weight);
            });

            gradesChartEl.innerHTML = Object.values(grouped).map(item => {
                const avg = item.wTotal > 0 ? (item.wSum / item.wTotal).toFixed(1) : 0;
                return `
                    <div class="chart-row">
                        <div class="chart-row-top">
                            <span>${escapeHtml(item.name)}</span>
                            <span style="color: ${item.color};">${avg} / 100</span>
                        </div>
                        <div class="progress-track">
                            <div class="progress-fill" style="width: ${Math.min(avg, 100)}%; background: ${item.color};"></div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        const studyChartEl = document.getElementById('analyticsStudyChart');
        if (!studyData.sessions || studyData.sessions.length === 0) {
            studyChartEl.innerHTML = `<div class="empty-state">Grafik için henüz çalışma kaydı yok.</div>`;
        } else {
            const byCourse = {};
            let maxMins = 0;

            studyData.sessions.forEach(s => {
                const key = s.course_name || 'Genel Çalışma';
                if (!byCourse[key]) {
                    byCourse[key] = { name: key, color: s.course_color || '#6366f1', minutes: 0 };
                }
                byCourse[key].minutes += Number(s.duration_minutes);
                if (byCourse[key].minutes > maxMins) maxMins = byCourse[key].minutes;
            });

            studyChartEl.innerHTML = Object.values(byCourse).map(item => {
                const barPct = maxMins > 0 ? Math.round((item.minutes / maxMins) * 100) : 0;
                return `
                    <div class="chart-row">
                        <div class="chart-row-top">
                            <span>${escapeHtml(item.name)}</span>
                            <span>${item.minutes} dk</span>
                        </div>
                        <div class="progress-track">
                            <div class="progress-fill" style="width: ${barPct}%; background: ${item.color};"></div>
                        </div>
                    </div>
                `;
            }).join('');
        }
    } catch (err) {
        console.error(err);
    }
}

// --- 10. PROFİL & HESAP AYARLARI ---
function loadProfileView() {
    const user = api.getUser();
    if (!user) return;
    document.getElementById('profEmail').value = user.email || '';
    document.getElementById('profFullName').value = user.full_name || '';
    document.getElementById('profLevel').value = user.education_level || 'universite';
}

document.getElementById('profileUpdateForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById('profileMsg');
    const errEl = document.getElementById('profileErr');
    msgEl.style.display = 'none';
    errEl.style.display = 'none';

    try {
        const res = await api.put('/auth/profile', {
            full_name: document.getElementById('profFullName').value,
            education_level: document.getElementById('profLevel').value
        });

        api.setSession(api.getToken(), res.user);
        document.getElementById('sidebarUserName').textContent = res.user.full_name;
        document.getElementById('sidebarUserLevel').textContent = res.user.education_level;
        updateWelcomeBanner();
        loadCourses();
        loadDashboard();

        msgEl.textContent = res.message;
        msgEl.style.display = 'block';
    } catch (err) {
        errEl.textContent = err.message;
        errEl.style.display = 'block';
    }
});

document.getElementById('passwordUpdateForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById('passMsg');
    const errEl = document.getElementById('passErr');
    msgEl.style.display = 'none';
    errEl.style.display = 'none';

    const current_password = document.getElementById('currPass').value;
    const new_password = document.getElementById('newPass').value;
    const confirm_password = document.getElementById('confirmNewPass').value;

    if (new_password !== confirm_password) {
        errEl.textContent = 'Yeni şifreler birbiriyle eşleşmiyor.';
        errEl.style.display = 'block';
        return;
    }

    try {
        const res = await api.put('/auth/password', {
            current_password,
            new_password
        });

        document.getElementById('passwordUpdateForm').reset();
        msgEl.textContent = res.message;
        msgEl.style.display = 'block';
    } catch (err) {
        errEl.textContent = err.message;
        errEl.style.display = 'block';
    }
});

document.getElementById('deleteAccountForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('deleteAccErr');
    errEl.style.display = 'none';

    const password = document.getElementById('deleteAccPass').value;

    const firstConfirm = confirm('Hesabını ve tüm akademik verilerini kalıcı olarak silmek istediğine emin misin? Bu işlem geri alınamaz!');
    if (!firstConfirm) return;

    try {
        const res = await api.post('/auth/delete-account', { password });
        alert(res.message);
        api.clearSession();
        window.location.href = '/index.html';
    } catch (err) {
        errEl.textContent = err.message;
        errEl.style.display = 'block';
    }
});

// İlk açılış
async function init() {
    await flushPendingStudySessions();
    restorePomodoroOnLoad();
    await loadCourses();
    await loadDashboard();
    await loadAssignments();
}

init();