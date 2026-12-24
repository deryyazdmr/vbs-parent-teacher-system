const STORAGE_KEY = "vbs-main-ui-demo-v2";

const seed = {
  homeworks: [
    { id: "h1", title: "Kesirlerle İşlemler", subject: "Matematik", due: "2026-12-24", status: "published", completed: 18, total: 24 },
    { id: "h2", title: "Haftalık Okuma Günlüğü", subject: "Türkçe", due: "2026-12-27", status: "draft", completed: 0, total: 24 },
    { id: "h3", title: "Madde ve Değişim Deneyi", subject: "Fen Bilimleri", due: "2026-12-29", status: "published", completed: 14, total: 24 },
  ],
  announcements: [
    { id: "a1", title: "Bilim Merkezi Gezisi", text: "28 Aralık Pazartesi günü saat 09.00'da okul bahçesinde buluşuyoruz.", date: "22 Aralık 2026" },
    { id: "a2", title: "Veli Bilgilendirme Toplantısı", text: "Dönem değerlendirme toplantımız 30 Aralık saat 18.30'da yapılacaktır.", date: "20 Aralık 2026" },
  ],
};

const iconPaths = {
  teacher: '<path d="M12 2 2 7l10 5 10-5-10-5Z"/><path d="M6 10v5c3 3 9 3 12 0v-5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  check: '<path d="m9 11 3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2Z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7Z"/>',
  bell: '<path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/>',
  home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10M9 20v-6h6v6"/>',
  message: '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/>',
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.74v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2Z"/><circle cx="12" cy="12" r="3"/>',
  qr: '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="m15 18-6-6 6-6"/>',
  food: '<path d="M3 2v7a3 3 0 0 0 3 3V2M6 12v10M21 15V2c-3 1-5 4-5 8v5h5Zm0 0v7"/>',
  logout: '<path d="M10 17l5-5-5-5M15 12H3M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>',
};

function icon(name, size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]}</svg>`;
}

let data = loadData();
let role = new URLSearchParams(location.search).get("role") || sessionStorage.getItem("vbs-demo-role") || "";
let view = "dashboard";
let toastTimer;
const app = document.querySelector("#app");
const modalRoot = document.querySelector("#modalRoot");

function loadData() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || structuredClone(seed); }
  catch { return structuredClone(seed); }
}
function saveData() { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
function esc(value) { return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;"); }
function showToast(text) {
  const toast = document.querySelector("#toast");
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2500);
}
function go(next) { view = next; modalRoot.innerHTML = ""; render(); window.scrollTo({ top: 0, behavior: "smooth" }); }
function selectRole(next) { role = next; view = "dashboard"; sessionStorage.setItem("vbs-demo-role", role); render(); }
function exitRole() { role = ""; view = "dashboard"; sessionStorage.removeItem("vbs-demo-role"); render(); }

function renderLogin() {
  document.querySelector('meta[name="theme-color"]').content = "#eef3fb";
  app.innerHTML = `<div class="page-container"><div class="login-wrapper">
    <header class="login-header"><h1 class="login-title">Veli Bilgilendirme Sistemi</h1><p class="login-subtitle">Devam etmek için kullanıcı türünüzü seçin</p></header>
    <section class="role-grid">
      <button class="role-card" data-role="teacher"><span class="role-card-top teacher-card-top">${icon("teacher",48)}</span><span class="role-card-bottom"><span class="role-card-title">Öğretmen Girişi</span><span class="role-card-text">Sınıfınızı yönetin, yoklama alın ve velilerle iletişim kurun.</span></span></button>
      <button class="role-card" data-role="parent"><span class="role-card-top parent-card-top">${icon("users",48)}</span><span class="role-card-bottom"><span class="role-card-title">Veli Girişi</span><span class="role-card-text">Öğrencinizin ödev, duyuru ve devam bilgilerini takip edin.</span></span></button>
    </section>
    <p class="demo-disclaimer">Sunum sürümüdür. Ekranlar ana projenin arayüzünü kullanır; gösterilen kişi ve kayıtlar örnek veridir.</p>
  </div></div>`;
  app.querySelectorAll("[data-role]").forEach(btn => btn.addEventListener("click", () => selectRole(btn.dataset.role)));
}

const teacherNav = [
  ["dashboard", "home", "Ana Sayfa"], ["homeworks", "book", "Ödevler"], ["announcements", "message", "Duyurular"], ["calendar", "calendar", "Takvim"], ["settings", "settings", "Ayarlar"],
];
const parentNav = [
  ["dashboard", "user", "Ana Sayfa"], ["homeworks", "book", "Ödevler"], ["announcements", "message", "Mesajlar"], ["calendar", "calendar", "Yoklama"], ["settings", "settings", "Ayarlar"],
];
function bottomNav(items, type) {
  return `<nav class="${type === "teacher" ? "teacher-bottom-nav" : "bottom-nav"}">${items.map(([key, glyph, label]) => `<button data-view="${key}" class="${view === key ? "active" : ""}">${icon(glyph,22)}<span>${label}</span>${type === "teacher" && view === key ? '<i class="active-dot"></i>' : ""}</button>`).join("")}</nav>`;
}
function bindNav() { app.querySelectorAll("[data-view]").forEach(btn => btn.addEventListener("click", () => go(btn.dataset.view))); }

function renderTeacherDashboard() {
  document.querySelector('meta[name="theme-color"]').content = "#2563eb";
  const published = data.homeworks.filter(h => h.status === "published").length;
  app.innerHTML = `<div class="teacher-home-page">
    <section class="teacher-home-hero"><div class="teacher-hero-top"><div><h1>5-A Sınıfı</h1><p>Öğretmen: Elif Nur Hırlı</p></div><button class="teacher-hero-qr" id="qrButton" aria-label="Sınıf QR kodu">${icon("qr",26)}</button></div>
      <div class="class-switcher"><select class="teacher-class-select" aria-label="Sınıf seç"><option>5-A Sınıfı</option><option>6-B Sınıfı</option></select><button type="button">Git</button></div>
    </section>
    <section class="teacher-stats-grid">
      <button class="teacher-stat-card" data-demo="Öğrenci listesi"><span class="teacher-stat-icon blue-icon">${icon("users",23)}</span><strong>24</strong><p>Toplam Öğrenci</p></button>
      <button class="teacher-stat-card" data-demo="Yoklama"><span class="teacher-stat-icon green-icon">${icon("check",23)}</span><strong>22</strong><p>Bugün Devam</p></button>
      <button class="teacher-stat-card" data-view="homeworks"><span class="teacher-stat-icon orange-icon">${icon("book",23)}</span><strong>${published}</strong><p>Bekleyen Ödev</p></button>
      <button class="teacher-stat-card" data-view="announcements"><span class="teacher-stat-icon purple-icon">${icon("bell",23)}</span><strong>${data.announcements.length}</strong><p>Duyurular</p></button>
    </section>
    <section class="teacher-section"><h2>Hızlı İşlemler</h2><div class="teacher-actions-grid">
      <button class="teacher-action-card bg-blue" data-demo="Yoklama ekranı örnek verilerle hazırdır."><strong>${icon("check",24)} Yoklama Al</strong><span class="action-label-sub">Başlat</span></button>
      <button class="teacher-action-card bg-green" data-view="homeworks"><strong>${icon("book",21)} Ödev Ekle</strong><span class="action-label-sub">Yeni Oluştur</span></button>
    </div></section>
    <section class="teacher-menu-card"><div class="teacher-menu-header"><h2>${icon("food",19)} Bugünün Menüsü</h2><button data-demo="Haftalık menü örneği">Tümü</button></div>
      <div class="teacher-menu-row"><span>Çorba:</span><strong>Mercimek çorbası</strong></div><div class="teacher-menu-row"><span>Ana yemek:</span><strong>Fırında tavuk ve pilav</strong></div><div class="teacher-menu-row"><span>Tatlı:</span><strong>Sütlaç</strong></div>
    </section>
    <section class="teacher-section"><h2>Son Öğrenci Hareketleri</h2><div class="teacher-activity-list">
      <div class="teacher-activity-item"><strong>Deniz Yılmaz eklendi</strong><p>Yeni öğrenci kaydı</p><small>Sistem Kaydı</small></div>
      <div class="teacher-activity-item"><strong>Ege Kaya eklendi</strong><p>Yeni öğrenci kaydı</p><small>Sistem Kaydı</small></div>
    </div></section>${bottomNav(teacherNav,"teacher")}</div>`;
  bindCommon();
  document.querySelector("#qrButton").addEventListener("click", showQr);
}

function renderTeacherHomeworks() {
  const published = data.homeworks.filter(h => h.status === "published").length;
  const drafts = data.homeworks.length - published;
  app.innerHTML = `<div class="teacher-homeworks-page">
    <header class="homework-app-header"><button class="homework-back-button" data-view="dashboard">${icon("arrow")}</button><div><h1>Ödev Yönetimi</h1><p>5-A Sınıfı</p></div><button class="homework-floating-add" id="addHomework">${icon("plus",25)}</button></header>
    <section class="homework-stats-row"><div class="homework-stat-card active"><strong>${data.homeworks.length}</strong><span>Tüm Ödevler</span></div><div class="homework-stat-card done"><strong>${published}</strong><span>Yayında</span></div><div class="homework-stat-card late"><strong>${drafts}</strong><span>Taslak</span></div></section>
    <section class="homework-list">${data.homeworks.map(homework => {
      const percent = Math.round(homework.completed / homework.total * 100);
      return `<article class="homework-card"><div class="homework-card-top"><span class="homework-subject-pill">${esc(homework.subject)}</span><span class="homework-status-pill ${homework.status === "draft" ? "draft" : ""}">${homework.status === "draft" ? "Taslak" : "Yayında"}</span></div><h2>${esc(homework.title)}</h2><p class="homework-date">Son teslim: ${formatDate(homework.due)}</p><div class="homework-progress-head"><span>Tamamlayan Öğrenci</span><strong>${homework.completed}/${homework.total}</strong></div><div class="homework-progress-track"><span style="width:${percent}%"></span></div><div class="homework-card-actions"><button class="homework-action-button" data-demo="Ödev ayrıntıları">${icon("book",17)} Görüntüle</button>${homework.status === "draft" ? `<button class="homework-action-button evaluate" data-publish="${homework.id}">Yayınla</button>` : `<button class="homework-action-button evaluate" data-demo="Değerlendirme listesi">Değerlendir</button>`}</div></article>`;
    }).join("")}</section>${bottomNav(teacherNav,"teacher")}</div>`;
  bindCommon();
  app.querySelectorAll("[data-publish]").forEach(btn => btn.addEventListener("click", () => { const item = data.homeworks.find(h => h.id === btn.dataset.publish); item.status = "published"; saveData(); renderTeacherHomeworks(); showToast("Ödev yayınlandı; veli ekranında görünür."); }));
  document.querySelector("#addHomework").addEventListener("click", () => showToast("Yeni ödev formu sunum sürümünde örneklenmiştir."));
}

function renderCalendar() {
  const events = data.homeworks.filter(h => h.status === "published");
  app.innerHTML = `<div class="calendar-page"><header class="calendar-header"><div class="calendar-titlebar"><button class="calendar-back-button" data-view="dashboard">${icon("arrow")}</button><div><h1>Sınıf Takvimi</h1><p>5-A Sınıfı</p></div>${role === "teacher" ? `<button class="calendar-add-button" data-demo="Yeni etkinlik formu">${icon("plus",25)}</button>` : `<span></span>`}</div></header>
    <div class="calendar-picker-wrap"><button class="calendar-month-select"><span>Aralık 2026</span>${icon("calendar",20)}</button></div>
    <div class="calendar-legend"><span><i class="exam"></i>Sınavlar</span><span><i class="event"></i>Etkinlikler ve ödev teslimleri</span></div>
    <section class="calendar-event-list">${events.map(h => { const d = new Date(h.due + "T12:00:00"); return `<button class="calendar-event-card" data-demo="${esc(h.title)} ayrıntısı"><span class="calendar-date-chip ${h.subject === "Matematik" ? "exam" : "event"}"><strong>${d.getDate()}</strong><span>ARA</span></span><span><h2>${esc(h.title)}</h2><p>${esc(h.subject)} dersi teslim tarihi</p><small>${formatDate(h.due)}</small></span></button>`; }).join("")}</section>
    ${bottomNav(role === "teacher" ? teacherNav : parentNav,role)}</div>`;
  bindCommon();
}

function renderAnnouncements() {
  app.innerHTML = `<div class="module-page"><header class="module-header"><div class="module-header-top"><button class="module-back-btn" data-view="dashboard">${icon("arrow")}</button><div><h1>${role === "teacher" ? "Sınıf Duyuruları" : "Mesajlar"}</h1><p>5-A Sınıfı</p></div></div></header><section class="module-content">${data.announcements.map(a => `<article class="announcement-card"><header><span class="audience-pill">${role === "teacher" ? "Tüm veliler" : "Öğretmen"}</span><time>${esc(a.date)}</time></header><h2>${esc(a.title)}</h2><p>${esc(a.text)}</p></article>`).join("")}</section>${bottomNav(role === "teacher" ? teacherNav : parentNav,role)}</div>`;
  bindCommon();
}

function renderParentDashboard() {
  document.querySelector('meta[name="theme-color"]').content = "#0ea54b";
  const visible = data.homeworks.filter(h => h.status === "published");
  app.innerHTML = `<div class="parent-page"><section class="parent-hero"><div class="hero-top"><div><h1 class="hero-title">Hoş Geldiniz</h1><p class="hero-subtitle">Veli Paneli</p></div><button class="hero-icon-button" data-view="announcements">${icon("bell",24)}<span>${data.announcements.length}</span></button></div><div class="student-card"><span class="student-avatar">DY</span><div><h2 class="student-name">Deniz Yılmaz</h2><p class="student-class">5-A Sınıfı</p></div></div></section>
    <section class="dashboard-section"><div class="stats-grid"><article class="stat-card green"><span class="stat-icon">${icon("user",26)}</span><h3 class="stat-value">%96</h3><p class="stat-title">Devam Durumu</p></article><article class="stat-card orange"><span class="stat-icon">${icon("book",26)}</span><h3 class="stat-value">${visible.length}</h3><p class="stat-title">Bekleyen Ödev</p></article><article class="stat-card red"><span class="stat-icon">${icon("bell",26)}</span><h3 class="stat-value">1</h3><p class="stat-title">Tamamlanan</p></article></div></section>
    <section class="dashboard-section"><h2 class="section-title">Hızlı Erişim</h2><div class="quick-grid"><button class="quick-card orange" data-view="homeworks"><span class="quick-icon">${icon("book",28)}</span><span class="quick-title">Ödevler</span></button><button class="quick-card purple" data-view="announcements"><span class="quick-icon">${icon("message",28)}</span><span class="quick-title">Mesajlar</span></button><button class="quick-card blue" data-demo="Duyurular veli ekranında görüntülenir."><span class="quick-icon">${icon("bell",28)}</span><span class="quick-title">Duyurular</span></button><button class="quick-card green" data-demo="Ders ortalamaları örnek ekranı"><span class="quick-icon">${icon("teacher",28)}</span><span class="quick-title">Notlar</span></button></div></section>
    <section class="dashboard-section"><div class="section-head-row"><h2 class="section-title">Bekleyen Ödevler</h2><button class="section-link" data-view="homeworks">Tümü</button></div><div class="list-grid">${visible.map(h => `<article class="info-card"><span class="subject-badge">${esc(h.subject)}</span><h3 class="info-card-title">${esc(h.title)}</h3><p class="info-card-meta">Son Tarih: ${formatDate(h.due)}</p></article>`).join("")}</div></section>${bottomNav(parentNav,"parent")}</div>`;
  bindCommon();
}

function renderParentHomeworks() {
  const visible = data.homeworks.filter(h => h.status === "published");
  app.innerHTML = `<div class="teacher-homeworks-page"><header class="module-header"><div class="module-header-top"><button class="module-back-btn" data-view="dashboard">${icon("arrow")}</button><div><h1>Ödevler</h1><p>Deniz Yılmaz • 5-A Sınıfı</p></div></div></header><section class="homework-list">${visible.map(h => `<article class="homework-card"><div class="homework-card-top"><span class="homework-subject-pill">${esc(h.subject)}</span><span class="homework-status-pill">Bekliyor</span></div><h2>${esc(h.title)}</h2><p class="homework-date">Son teslim: ${formatDate(h.due)}</p><button class="homework-action-button" data-demo="Ödev açıklaması ve öğretmen notu">${icon("book",17)} Ödevi Gör</button></article>`).join("")}</section>${bottomNav(parentNav,"parent")}</div>`;
  bindCommon();
}

function renderSettings() {
  app.innerHTML = `<div class="module-page"><header class="module-header"><div class="module-header-top"><button class="module-back-btn" data-view="dashboard">${icon("arrow")}</button><div><h1>Ayarlar</h1><p>${role === "teacher" ? "Öğretmen" : "Veli"} hesabı</p></div></div></header><section class="module-content"><article class="announcement-card"><h2>Sunum Modu</h2><p>Bu sürüm veritabanı kullanmaz. Örnek değişiklikler yalnızca bu tarayıcıda tutulur.</p></article><button class="teacher-action-card bg-blue" id="resetDemo"><strong>${icon("settings",22)} Demo verilerini sıfırla</strong><span class="action-label-sub">İlk örnek kayıtlara dön</span></button><button class="teacher-action-card bg-green" id="exitRole"><strong>${icon("logout",22)} Rol seçimine dön</strong><span class="action-label-sub">Öğretmen veya veli ekranını seç</span></button></section>${bottomNav(role === "teacher" ? teacherNav : parentNav,role)}</div>`;
  bindCommon();
  document.querySelector("#resetDemo").addEventListener("click", () => { data = structuredClone(seed); saveData(); showToast("Demo verileri sıfırlandı."); });
  document.querySelector("#exitRole").addEventListener("click", exitRole);
}

function formatDate(value) { return new Date(value + "T12:00:00").toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }); }
function bindCommon() {
  bindNav();
  app.querySelectorAll("[data-demo]").forEach(btn => btn.addEventListener("click", () => showToast(btn.dataset.demo)));
}
function showQr() {
  modalRoot.innerHTML = `<div class="modal-backdrop"><section class="modal"><div class="modal-header"><h2>Sınıf Katılım QR</h2><button class="modal-close">×</button></div><div class="qr-placeholder" aria-label="Temsili QR kod"></div><p class="modal-note"><strong>5-A Sınıfı</strong><br>Demo sınıf kodu: VBS-5A</p></section></div>`;
  modalRoot.querySelector(".modal-close").addEventListener("click", () => modalRoot.innerHTML = "");
  modalRoot.querySelector(".modal-backdrop").addEventListener("click", e => { if (e.target === e.currentTarget) modalRoot.innerHTML = ""; });
}

function render() {
  if (!role) return renderLogin();
  if (view === "settings") return renderSettings();
  if (view === "calendar") return renderCalendar();
  if (view === "announcements") return renderAnnouncements();
  if (view === "homeworks") return role === "teacher" ? renderTeacherHomeworks() : renderParentHomeworks();
  return role === "teacher" ? renderTeacherDashboard() : renderParentDashboard();
}

render();
