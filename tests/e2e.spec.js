const { test, expect } = require('@playwright/test');

const BASE_URL = 'http://localhost:5000';
const TEST_EMAIL = `ui_${Date.now()}@odoventa.local`;
const TEST_PASS = 'Test1234!';

test('Odoventa Uçtan Uca Arayüz Akışı', async ({ page }) => {
    page.on('dialog', async dialog => {
        await dialog.accept();
    });

    // 1. Kayıt Ol
    await page.goto(`${BASE_URL}/index.html`);
    await page.click('#tabRegister');
    await expect(page.locator('#registerForm')).toBeVisible();

    await page.fill('#regName', 'UI Test Öğrencisi');
    await page.fill('#regEmail', TEST_EMAIL);
    await page.fill('#regPassword', TEST_PASS);
    await page.click('#registerForm button[type="submit"]');

    // Kayıt sonrası otomatik dashboard'a geçmezse giriş formuyla gir
    await page.waitForTimeout(800);
    if (!page.url().includes('dashboard.html')) {
        if (!(await page.locator('#loginForm').isVisible())) {
            await page.click('#tabLogin');
        }
        await page.fill('#loginEmail', TEST_EMAIL);
        await page.fill('#loginPassword', TEST_PASS);
        await page.click('#loginForm button[type="submit"]');
    }

    await expect(page).toHaveURL(/dashboard\.html/, { timeout: 10000 });

    // 2. Yeni Ders Ekle
    await page.click('button[data-view="courses"]');
    await page.click('text=+ Yeni Ders Ekle');
    await page.fill('#courseCode', 'BİLP301');
    await page.fill('#courseName', 'Yazılım Mühendisliği');
    await page.click('#courseForm button[type="submit"]');
    await expect(page.locator('#coursesGrid')).toContainText('Yazılım Mühendisliği');

    // 3. Yeni Not Ekle & Düzenle
    await page.click('button[data-view="grades"]');
    await page.click('text=+ Yeni Not Gir');
    await page.fill('#gradeTitle', 'Vize');
    await page.fill('#gradeScore', '50');
    await page.fill('#gradeWeight', '40');
    await page.click('#gradeForm button[type="submit"]');

    await expect(page.locator('#gradesContainer')).toContainText('50 Puan');
    await expect(page.locator('#gradesContainer')).toContainText('66.67');

    // Düzenle butonuna basıp puanı 70 yap
    await page.click('#gradesContainer button:has-text("Düzenle")');
    await page.fill('#gradeScore', '70');
    await page.click('#gradeForm button[type="submit"]');
    await expect(page.locator('#gradesContainer')).toContainText('70 Puan');

    // 4. Koyu Tema Geçişi
    await page.click('#themeToggleBtn');
    await expect(page.locator('body')).toHaveClass(/dark-mode/);

    // 5. Test Hesabını Profil & Ayarlar'dan Sil
    await page.click('button[data-view="profile"]');
    await page.fill('#deleteAccPass', TEST_PASS);
    await page.click('#deleteAccountForm button[type="submit"]');
    await expect(page).toHaveURL(/index\.html/, { timeout: 10000 });
});