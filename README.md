# Odoventa — Academic Control Panel & Productivity Suite
# Odoventa — Akademik Kontrol Paneli ve Verimlilik Platformu

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Render-6366f1?style=for-the-badge)](https://odoventa.onrender.com/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://neon.tech/)

---

## 🇬🇧 English

**Odoventa** is a full-stack academic management and student productivity web application designed to centralize courses, assignments, exams, weighted grade calculations, weekly schedules, and Pomodoro study tracking in one responsive interface.

### Key Features
* **Dashboard & Overview:** Real-time summary of active courses, pending/completed/overdue assignments, and upcoming exam countdowns.
* **Course & Assignment Management:** Color-coded course organization with priority-tagged assignments, filtering, search, and completion tracking.
* **Exam Tracker & Monthly Calendar:** Countdown badges for upcoming exams, interactive monthly calendar view, and one-click `.ics` calendar export.
* **Weighted Grade & Target Simulator:** Automatic weighted average calculation per course alongside an interactive simulator showing the exact score needed on remaining exams to hit a target grade.
* **Weekly Class Schedule:** Day-by-day timetable management with classroom and time slot details.
* **Persistent Pomodoro Timer & Study Logs:** Real-time system-clock-synchronized Pomodoro timer (survives page reloads and background tabs) with offline fallback queue and course-based study analytics.
* **Personalization & Security:** JWT-based authentication, dark/light theme persistence, responsive mobile navigation, and full profile/password/account management.

### Tech Stack
* **Frontend:** HTML5, CSS3 (Responsive Grid/Flexbox, Dark Mode), Vanilla JavaScript (ES6+)
* **Backend:** Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`
* **Database:** PostgreSQL (Hosted on Neon.tech)
* **Deployment:** Render Web Service

### Local Installation
1. Clone the repository:
```bash
git clone [https://github.com/kerimttar/odoventa.git](https://github.com/kerimttar/odoventa.git)
cd odoventa
```
2. Install dependencies:
```bash
npm install
```
3. Configure environment variables in a `.env` file:
```env
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_jwt_secret_key
PORT=3000
```
4. Apply the database schema (`schema.sql`) to your PostgreSQL instance and start the server:
```bash
node server.js
```

---

## 🇹🇷 Türkçe

**Odoventa**, öğrencilerin derslerini, ödevlerini, sınav geri sayımlarını, ağırlıklı not ortalamalarını, haftalık ders programlarını ve Pomodoro çalışma seanslarını tek bir merkezden yönetmesini sağlayan full-stack akademik kontrol paneli uygulamasıdır.

### Öne Çıkan Özellikler
* **Kontrol Paneli (Dashboard):** Aktif ders sayısı, bekleyen/tamamlanan/gecikmiş ödevler ve yaklaşan sınavların anlık özeti.
* **Ders ve Ödev Yönetimi:** Renk kodlu ders kartları, öncelik seviyeli ödev takibi, arama ve duruma göre filtreleme.
* **Sınav Takibi ve Aylık Takvim:** Sınavlara kalan gün sayacı, aylık etkileşimli takvim görünümü ve tek tıkla `.ics` formatında dışa aktarma.
* **Not Takibi ve Hedef Ortalama Simülatörü:** Ders bazlı ağırlıklı ortalama hesabı ve kalan sınav yüzdesine göre hedef ortalamayı tutturmak için gereken minimum puanı hesaplayan simülatör.
* **Haftalık Ders Programı:** Gün bazlı ders saatleri ve derslik yönetimi.
* **Kalıcı Pomodoro Zamanlayıcı ve Çalışma Analizi:** Tarayıcı sekmesi kapansa veya arka plana alınsa bile sistem saatine göre doğru akan Pomodoro sayacı, bağlantı kesintilerine karşı yerel yedekleme kuyruğu ve ders bazlı çalışma süresi grafikleri.
* **Kişiselleştirme ve Güvenlik:** JWT tabanlı kimlik doğrulama, koyu/açık tema desteği, mobil uyumlu arayüz ve profil/şifre yönetimi.

### Kullanılan Teknolojiler
* **Frontend:** HTML5, CSS3 (Responsive Tasarım, Koyu/Açık Tema), Vanilla JavaScript
* **Backend:** Node.js, Express.js, JWT, bcryptjs
* **Veritabanı:** PostgreSQL (Neon.tech)
* **Yayınlama (Deployment):** Render

### Kurulum
1. Repoyu klonlayın:
```bash
git clone [https://github.com/kerimttar/odoventa.git](https://github.com/kerimttar/odoventa.git)
cd odoventa
```
2. Bağımlılıkları yükleyin:
```bash
npm install
```
3. Ana dizinde `.env` dosyası oluşturup gerekli değişkenleri tanımlayın:
```env
DATABASE_URL=postgresql_baglanti_adresiniz
JWT_SECRET=gizli_jwt_anahtariniz
PORT=3000
```
4. `schema.sql` dosyasını PostgreSQL veritabanınızda çalıştırıp sunucuyu başlatın:
```bash
node server.js
```

---

## 🚀 Live Application / Canlı Uygulama
👉 **[https://odoventa.onrender.com/](https://odoventa.onrender.com/)**
