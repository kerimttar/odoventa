const BASE_URL = 'http://localhost:5000/api';
const TEST_EMAIL = `test_${Date.now()}@odoventa.local`;
const TEST_PASS = 'Test1234!';
const NEW_PASS = 'Test5678!';

let token = '';
let courseId = null;
let assignmentId = null;
let examId = null;
let gradeId = null;
let scheduleId = null;

async function req(method, path, body = null, auth = true) {
    const headers = { 'Content-Type': 'application/json' };
    if (auth && token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${BASE_URL}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : null
    });

    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
}

function assert(condition, label) {
    if (!condition) {
        console.error(`❌ BAŞARISIZ: ${label}`);
        process.exit(1);
    }
    console.log(`✅ GEÇTİ: ${label}`);
}

async function runTests() {
    console.log('🚀 Odoventa Otomatik Sistem Testi Başlıyor...\n');

    // 1. Kayıt & Giriş
    const reg = await req('POST', '/auth/register', {
        full_name: 'Test Öğrencisi',
        email: TEST_EMAIL,
        password: TEST_PASS,
        education_level: 'universite'
    }, false);
    assert(reg.status === 201 || reg.status === 200, 'Yeni kullanıcı kaydı');

    const badLogin = await req('POST', '/auth/login', {
        email: TEST_EMAIL,
        password: 'yanlis_sifre'
    }, false);
    assert(badLogin.status === 400 || badLogin.status === 401, 'Yanlış şifre ile giriş engellendi');

    const login = await req('POST', '/auth/login', {
        email: TEST_EMAIL,
        password: TEST_PASS
    }, false);
    token = login.data.token;
    assert(Boolean(token), 'Doğru şifre ile giriş ve JWT token alımı');

    // 2. Ders Ekle & Düzenle
    const courseCreate = await req('POST', '/courses', {
        course_code: 'BİLP201',
        course_name: 'Veritabanı Yönetim Sistemleri',
        color: '#6366f1'
    });
    courseId = courseCreate.data.id;
    assert(courseCreate.status === 201 && courseId, 'Ders oluşturma');

    const courseEdit = await req('PUT', `/courses/${courseId}`, {
        course_code: 'BİLP201',
        course_name: 'İleri Veritabanı',
        color: '#10b981'
    });
    assert(courseEdit.status === 200, 'Ders güncelleme');

    // 3. Ödev Ekle, Tamamla & Düzenle
    const futureDate = new Date(Date.now() + 86400000 * 3).toISOString();
    const assignCreate = await req('POST', '/assignments', {
        course_id: courseId,
        title: 'PostgreSQL Normalizasyon Ödevi',
        description: '3NF tabloları hazırlanacak',
        due_date: futureDate,
        priority: 'high'
    });
    assignmentId = assignCreate.data.id;
    assert(assignCreate.status === 201 && assignmentId, 'Ödev oluşturma');

    const assignToggle = await req('PATCH', `/assignments/${assignmentId}/toggle`);
    assert(assignToggle.status === 200, 'Ödev tamamlandı işaretleme');

    const assignEdit = await req('PUT', `/assignments/${assignmentId}`, {
        course_id: courseId,
        title: 'PostgreSQL Normalizasyon (Güncel)',
        description: 'Güncel açıklama',
        due_date: futureDate,
        priority: 'medium'
    });
    assert(assignEdit.status === 200, 'Ödev düzenleme');

    // 4. Sınav Ekle & Düzenle
    const examCreate = await req('POST', '/exams', {
        course_id: courseId,
        exam_type: 'Vize',
        exam_date: futureDate,
        notes: 'İlk 4 ünite'
    });
    examId = examCreate.data.id;
    assert(examCreate.status === 201 && examId, 'Sınav oluşturma');

    const examEdit = await req('PUT', `/exams/${examId}`, {
        course_id: courseId,
        exam_type: 'Vize',
        exam_date: futureDate,
        notes: 'İlk 5 ünite, D-204'
    });
    assert(examEdit.status === 200, 'Sınav düzenleme');

    // 5. Not Takibi, Düzenleme & %100 Etki Sınırı
    const gradeCreate = await req('POST', '/grades', {
        course_id: courseId,
        title: 'Vize',
        score: 50,
        weight: 40
    });
    gradeId = gradeCreate.data.id;
    assert(gradeCreate.status === 201 && gradeId, 'İlk not girişi (%40)');

    const gradeEdit = await req('PUT', `/grades/${gradeId}`, {
        course_id: courseId,
        title: 'Vize',
        score: 65,
        weight: 40
    });
    assert(gradeEdit.status === 200, 'Not düzenleme');

    const gradeOverflow = await req('POST', '/grades', {
        course_id: courseId,
        title: 'Final',
        score: 80,
        weight: 70
    });
    assert(gradeOverflow.status === 400, '%100 etki yüzdesi aşımı engellendi');

    // 6. Ders Programı & Çakışma Kontrolleri
    const badSchedule = await req('POST', '/schedules', {
        course_id: courseId,
        day_of_week: 1,
        start_time: '14:00',
        end_time: '12:00',
        classroom: 'B-101'
    });
    assert(badSchedule.status === 400, 'Ters saat (14:00 - 12:00) engellendi');

    const schedCreate = await req('POST', '/schedules', {
        course_id: courseId,
        day_of_week: 1,
        start_time: '09:00',
        end_time: '11:00',
        classroom: 'B-101'
    });
    scheduleId = schedCreate.data.id;
    assert(schedCreate.status === 201 && scheduleId, 'Ders saati ekleme');

    const schedConflict = await req('POST', '/schedules', {
        course_id: courseId,
        day_of_week: 1,
        start_time: '10:00',
        end_time: '12:00',
        classroom: 'B-102'
    });
    assert(schedConflict.status === 400, 'Aynı gün saat çakışması engellendi');

    const schedEdit = await req('PUT', `/schedules/${scheduleId}`, {
        course_id: courseId,
        day_of_week: 1,
        start_time: '11:00',
        end_time: '13:00',
        classroom: 'Lab-2'
    });
    assert(schedEdit.status === 200, 'Ders saati düzenleme');

    // 7. Çalışma Süresi & Dashboard
    const studyCreate = await req('POST', '/study', {
        course_id: courseId,
        duration_minutes: 25,
        notes: 'Otomatik test Pomodoro seansı'
    });
    assert(studyCreate.status === 201, 'Pomodoro / çalışma süresi kaydı');

    const dash = await req('GET', '/dashboard');
    assert(dash.status === 200 && dash.data.stats.totalCourses === 1, 'Dashboard istatistik senkronu');

    // 8. Profil, Şifre Değiştirme & Hesap Temizliği
    const passUpdate = await req('PUT', '/auth/password', {
        current_password: TEST_PASS,
        new_password: NEW_PASS
    });
    assert(passUpdate.status === 200, 'Şifre güncelleme');

    const accDelete = await req('POST', '/auth/delete-account', {
        password: NEW_PASS
    });
    assert(accDelete.status === 200, 'Test hesabı ve tüm verileri temizlendi');

    console.log('\n🎉 TÜM TESTLER SORUNSUZ GEÇTİ! Canlıya almaya hazır.');
}

runTests().catch(err => {
    console.error('❌ Beklenmeyen test hatası:', err);
    process.exit(1);
});