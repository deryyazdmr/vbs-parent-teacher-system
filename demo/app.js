const STORAGE_KEY = "vbs-static-demo-v1";

const defaultData = {
  homeworks: [
    {
      id: "hw-kesirler",
      title: "Kesirlerle İşlemler",
      subject: "Matematik",
      description: "Ders kitabındaki 42–45. sayfaları tamamlayın.",
      dueDate: "2026-12-24",
      status: "published",
      completed: 3,
      total: 4,
    },
    {
      id: "hw-okuma",
      title: "Haftalık Okuma Günlüğü",
      subject: "Türkçe",
      description: "Okuduğunuz kitabı 5 cümleyle özetleyin.",
      dueDate: "2026-12-27",
      status: "draft",
      completed: 0,
      total: 4,
    },
    {
      id: "hw-fen",
      title: "Madde ve Değişim Deneyi",
      subject: "Fen Bilimleri",
      description: "Deney gözlem formunu doldurup teslim edin.",
      dueDate: "2026-12-29",
      status: "published",
      completed: 1,
      total: 4,
    },
  ],
  announcements: [
    {
      id: "ann-gezi",
      title: "Bilim Merkezi Gezisi",
      content: "28 Aralık Pazartesi günü saat 09.00'da okul bahçesinde buluşuyoruz.",
      date: "2026-12-22T09:30:00",
    },
    {
      id: "ann-toplanti",
      title: "Veli Bilgilendirme Toplantısı",
      content: "Dönem değerlendirme toplantımız 30 Aralık saat 18.30'da yapılacaktır.",
      date: "2026-12-20T14:15:00",
    },
  ],
  students: [
    { id: "s1", name: "Deniz Yılmaz", parent: "Selin Yılmaz", attendance: 96 },
    { id: "s2", name: "Ege Kaya", parent: "Murat Kaya", attendance: 92 },
    { id: "s3", name: "Ada Demir", parent: "Zeynep Demir", attendance: 98 },
    { id: "s4", name: "Mert Şahin", parent: "Banu Şahin", attendance: 94 },
  ],
};

const teacherNav = [
  ["dashboard", "▦", "Genel Bakış"],
  ["calendar", "▣", "Takvim"],
  ["homeworks", "✎", "Ödevler"],
  ["announcements", "◎", "Duyurular"],
  ["students", "◉", "Öğrenciler"],
];

const parentNav = [
  ["dashboard", "▦", "Ana Sayfa"],
  ["homeworks", "✎", "Ödevler"],
  ["announcements", "◎", "Duyurular"],
  ["calendar", "▣", "Takvim"],
];

let data = loadData();
let role = "teacher";
let view = location.hash.replace("#", "") || "dashboard";
let toastTimer;

const app = document.querySelector("#app");
const nav = document.querySelector("#mainNav");
const pageTitle = document.querySelector("#pageTitle");
const profileName = document.querySelector("#profileName");
const profileMeta = document.querySelector("#profileMeta");
const profileAvatar = document.querySelector("#profileAvatar");

function loadData() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : structuredClone(defaultData);
  } catch {
    return structuredClone(defaultData);
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatDate(dateValue, options = {}) {
  const { year, ...dateOptions } = options;
  return new Date(`${dateValue.slice(0, 10)}T12:00:00`).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: year ? "numeric" : undefined,
    ...dateOptions,
  });
}

function initials(name) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toLocaleUpperCase("tr-TR");
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function visibleHomeworks() {
  return role === "parent"
    ? data.homeworks.filter((item) => item.status === "published")
    : data.homeworks;
}

function setRole(nextRole) {
  role = nextRole;
  document.querySelectorAll("[data-role]").forEach((button) => {
    button.classList.toggle("active", button.dataset.role === role);
  });

  if (role === "teacher") {
    profileName.textContent = "Elif Demo Öğretmen";
    profileMeta.textContent = "5-A Demo Sınıfı";
    profileAvatar.textContent = "ED";
  } else {
    profileName.textContent = "Selin Demo Veli";
    profileMeta.textContent = "Deniz Yılmaz • 5-A";
    profileAvatar.textContent = "SV";
    if (view === "students") view = "dashboard";
  }

  renderNav();
  render();
}

function renderNav() {
  const items = role === "teacher" ? teacherNav : parentNav;
  nav.innerHTML = items
    .map(
      ([key, icon, label]) => `
        <button class="nav-button ${view === key ? "active" : ""}" type="button" data-view="${key}">
          <span class="nav-icon">${icon}</span>
          <span>${label}</span>
        </button>`,
    )
    .join("");

  nav.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => navigate(button.dataset.view));
  });
}

function navigate(nextView) {
  view = nextView;
  history.replaceState(null, "", `#${view}`);
  document.body.classList.remove("menu-open");
  renderNav();
  render();
  app.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function statCard(icon, tone, value, label) {
  return `
    <article class="stat-card">
      <span class="stat-icon ${tone}">${icon}</span>
      <div><strong>${value}</strong><small>${label}</small></div>
    </article>`;
}

function homeworkQuickItem(homework) {
  const date = new Date(`${homework.dueDate}T12:00:00`);
  const percent = Math.round((homework.completed / homework.total) * 100);
  return `
    <div class="quick-item">
      <div class="date-chip">
        <strong>${date.getDate()}</strong>
        <span>${date.toLocaleDateString("tr-TR", { month: "short" })}</span>
      </div>
      <div class="quick-copy">
        <strong>${escapeHtml(homework.title)}</strong>
        <small>${escapeHtml(homework.subject)} • ${formatDate(homework.dueDate)}</small>
      </div>
      <span class="badge ${homework.status}">${homework.status === "published" ? "Yayında" : "Taslak"}</span>
      ${
        role === "teacher"
          ? `<div class="progress-row" style="grid-column: 2 / -1">
              <div class="progress-meta"><span>Tamamlanma</span><span>${homework.completed}/${homework.total}</span></div>
              <div class="progress"><span style="width:${percent}%"></span></div>
            </div>`
          : ""
      }
    </div>`;
}

function renderDashboard() {
  const published = data.homeworks.filter((item) => item.status === "published");
  const drafts = data.homeworks.filter((item) => item.status === "draft");
  pageTitle.textContent = role === "teacher" ? "Genel Bakış" : "Veli Ana Sayfası";

  const hero =
    role === "teacher"
      ? {
          kicker: "5-A Demo Sınıfı",
          title: "Günaydın, Elif Öğretmen",
          description:
            "Sınıfınızın ödev, duyuru ve öğrenci takibini tek ekrandan yönetin.",
        }
      : {
          kicker: "Deniz Yılmaz • 5-A",
          title: "Merhaba, Selin Hanım",
          description:
            "Çocuğunuzun yayınlanmış ödevlerini, duyurularını ve yaklaşan tarihlerini takip edin.",
        };

  const stats =
    role === "teacher"
      ? [
          statCard("◉", "blue", data.students.length, "Toplam öğrenci"),
          statCard("✎", "green", published.length, "Yayınlanmış ödev"),
          statCard("◌", "amber", drafts.length, "Taslak ödev"),
          statCard("◎", "purple", data.announcements.length, "Aktif duyuru"),
        ]
      : [
          statCard("✎", "blue", published.length, "Bekleyen ödev"),
          statCard("✓", "green", "%96", "Devam oranı"),
          statCard("◎", "amber", data.announcements.length, "Yeni duyuru"),
          statCard("★", "purple", "5-A", "Sınıf"),
        ];

  app.innerHTML = `
    <section class="hero">
      <div class="hero-copy">
        <span class="hero-kicker">• ${hero.kicker}</span>
        <h1>${hero.title}</h1>
        <p>${hero.description}</p>
      </div>
      <div class="hero-date"><strong>22</strong><span>Aralık 2026</span></div>
    </section>

    <section class="stats-grid">${stats.join("")}</section>

    <section class="content-grid">
      <div class="panel">
        <div class="panel-header">
          <h2>Yaklaşan Ödevler</h2>
          <button class="secondary-button" type="button" data-go="homeworks">Tümünü Gör</button>
        </div>
        <div class="quick-list">
          ${visibleHomeworks().map(homeworkQuickItem).join("") || '<div class="empty-state">Yayınlanmış ödev yok.</div>'}
        </div>
      </div>

      <aside class="panel">
        <div class="panel-header"><h2>Son Duyurular</h2></div>
        <div class="quick-list">
          ${data.announcements
            .slice(0, 2)
            .map(
              (announcement) => `
                <div class="quick-item" style="grid-template-columns:38px 1fr">
                  <span class="stat-icon amber" style="width:38px;height:38px">◎</span>
                  <div class="quick-copy">
                    <strong>${escapeHtml(announcement.title)}</strong>
                    <small>${formatDate(announcement.date)}</small>
                  </div>
                </div>`,
            )
            .join("")}
        </div>
      </aside>
    </section>`;

  app.querySelector("[data-go='homeworks']").addEventListener("click", () => navigate("homeworks"));
}

function renderCalendar() {
  pageTitle.textContent = "Takvim";
  const events = visibleHomeworks().filter((item) => item.status === "published");
  const firstDay = new Date(2026, 11, 1);
  const leading = (firstDay.getDay() + 6) % 7;
  const cells = [
    ...Array.from({ length: leading }, () => '<div class="calendar-day empty"></div>'),
    ...Array.from({ length: 31 }, (_, index) => {
      const day = index + 1;
      const dateKey = `2026-12-${String(day).padStart(2, "0")}`;
      const dayEvents = events.filter((item) => item.dueDate === dateKey);
      return `
        <div class="calendar-day ${day === 22 ? "today" : ""}">
          <span>${day}</span>
          ${dayEvents
            .map(
              (event) => `<button class="calendar-event" type="button" data-event="${event.id}" title="${escapeHtml(event.title)}">${escapeHtml(event.title)}</button>`,
            )
            .join("")}
        </div>`;
    }),
  ];

  app.innerHTML = `
    <div class="section-heading">
      <div><h1>Sınıf Takvimi</h1><p>Yalnızca yayınlanmış ödev teslim tarihleri gösterilir.</p></div>
      ${role === "teacher" ? '<button class="primary-button" type="button" data-go="homeworks">+ Yeni Ödev</button>' : ""}
    </div>
    <section class="calendar-layout">
      <div class="calendar">
        <div class="calendar-toolbar"><strong>Aralık 2026</strong><span class="badge published">Bugün: 22 Aralık</span></div>
        <div class="calendar-weekdays">${["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"].map((day) => `<span>${day}</span>`).join("")}</div>
        <div class="calendar-grid">${cells.join("")}</div>
      </div>
      <aside class="calendar-side">
        ${events
          .map(
            (event) => `
              <article class="panel">
                <span class="badge published">${escapeHtml(event.subject)}</span>
                <h3>${escapeHtml(event.title)}</h3>
                <p>${escapeHtml(event.description)}</p>
                <small>${formatDate(event.dueDate, { year: true })}</small>
              </article>`,
          )
          .join("")}
      </aside>
    </section>`;

  app.querySelectorAll("[data-event]").forEach((button) => {
    button.addEventListener("click", () => {
      const event = events.find((item) => item.id === button.dataset.event);
      showToast(`${event.title} • ${formatDate(event.dueDate)}`);
    });
  });
  app.querySelector("[data-go='homeworks']")?.addEventListener("click", () => navigate("homeworks"));
}

function homeworkCard(homework) {
  const percent = Math.round((homework.completed / homework.total) * 100);
  return `
    <article class="homework-card">
      <div class="card-row">
        <span class="badge ${homework.status}">${homework.status === "published" ? "Yayında" : "Taslak"}</span>
        <small>${formatDate(homework.dueDate)}</small>
      </div>
      <h3>${escapeHtml(homework.title)}</h3>
      <p><strong>${escapeHtml(homework.subject)}</strong> • ${escapeHtml(homework.description)}</p>
      ${
        role === "teacher"
          ? `<div class="progress-row">
              <div class="progress-meta"><span>Tamamlayan öğrenci</span><span>${homework.completed}/${homework.total}</span></div>
              <div class="progress"><span style="width:${percent}%"></span></div>
            </div>
            <div class="card-actions">
              ${homework.status === "draft" ? `<button class="primary-button" type="button" data-publish="${homework.id}">Yayınla</button>` : ""}
              <button class="secondary-button" type="button" data-demo-action="Düzenleme ekranı demoda temsili olarak gösterilir.">Düzenle</button>
            </div>`
          : `<div class="card-actions"><span class="badge pending">Bekliyor</span></div>`
      }
    </article>`;
}

function renderHomeworks() {
  pageTitle.textContent = "Ödevler";
  const items = visibleHomeworks();
  app.innerHTML = `
    <div class="section-heading">
      <div>
        <h1>${role === "teacher" ? "Ödev Yönetimi" : "Deniz'in Ödevleri"}</h1>
        <p>${role === "teacher" ? "Taslak ve yayınlanmış ödevleri yönetin." : "Yalnızca öğretmenin yayınladığı ödevler gösterilir."}</p>
      </div>
      ${role === "teacher" ? '<button class="primary-button" type="button" data-demo-action="Yeni ödev formu gerçek uygulamada veritabanına kaydeder.">+ Yeni Ödev</button>' : ""}
    </div>
    <section class="homework-grid">
      ${items.map(homeworkCard).join("") || '<div class="empty-state"><strong>Henüz ödev yok</strong>Yayınlanan ödevler burada görünür.</div>'}
    </section>`;

  app.querySelectorAll("[data-publish]").forEach((button) => {
    button.addEventListener("click", () => {
      const homework = data.homeworks.find((item) => item.id === button.dataset.publish);
      homework.status = "published";
      saveData();
      renderHomeworks();
      showToast("Ödev yayınlandı. Artık veli ekranında da görünür.");
    });
  });
  bindDemoActions();
}

function announcementCard(announcement) {
  return `
    <article class="announcement-card">
      <div class="announcement-head">
        <span class="badge published">Tüm veliler</span>
        <time>${formatDate(announcement.date, { year: true })}</time>
      </div>
      <h3>${escapeHtml(announcement.title)}</h3>
      <p>${escapeHtml(announcement.content)}</p>
      ${role === "teacher" ? `<div class="card-actions"><button class="danger-button" type="button" data-delete-announcement="${announcement.id}">Sil</button></div>` : ""}
    </article>`;
}

function renderAnnouncements() {
  pageTitle.textContent = "Duyurular";
  app.innerHTML = `
    <div class="section-heading">
      <div><h1>Sınıf Duyuruları</h1><p>${role === "teacher" ? "5-A sınıfı velilerine gönderilen duyurular." : "Deniz'in sınıfına ait güncel duyurular."}</p></div>
    </div>
    <section class="announcement-layout">
      <div class="announcement-list">
        ${data.announcements.map(announcementCard).join("") || '<div class="empty-state"><strong>Henüz duyuru yok</strong>Yeni duyurular burada görünür.</div>'}
      </div>
      ${
        role === "teacher"
          ? `<form class="form-card" id="announcementForm">
              <h2>Yeni Duyuru</h2>
              <p>Bu demo kaydı tarayıcınızda saklanır.</p>
              <label><span>Başlık</span><input name="title" maxlength="80" required placeholder="Duyuru başlığı" /></label>
              <label><span>Açıklama</span><textarea name="content" rows="5" maxlength="300" required placeholder="Duyuru metni"></textarea></label>
              <button class="primary-button" type="submit">Velilere Yayınla</button>
            </form>`
          : `<aside class="panel"><div class="panel-header"><h2>Bildirim</h2></div><p>Duyurular yalnızca Deniz'in bağlı olduğu 5-A sınıfından gelir.</p></aside>`
      }
    </section>`;

  document.querySelector("#announcementForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    data.announcements.unshift({
      id: `ann-${Date.now()}`,
      title: String(form.get("title")).trim(),
      content: String(form.get("content")).trim(),
      date: new Date().toISOString(),
    });
    saveData();
    renderAnnouncements();
    showToast("Duyuru demo verisine eklendi.");
  });

  app.querySelectorAll("[data-delete-announcement]").forEach((button) => {
    button.addEventListener("click", () => {
      data.announcements = data.announcements.filter(
        (item) => item.id !== button.dataset.deleteAnnouncement,
      );
      saveData();
      renderAnnouncements();
      showToast("Duyuru silindi.");
    });
  });
}

function renderStudents() {
  if (role !== "teacher") return navigate("dashboard");
  pageTitle.textContent = "Öğrenciler";
  app.innerHTML = `
    <div class="section-heading">
      <div><h1>5-A Öğrenci Listesi</h1><p>Sınıfa kayıtlı uydurma demo öğrencileri.</p></div>
      <button class="primary-button" type="button" data-demo-action="Öğrenci ekleme gerçek uygulamada yetki kontrolüyle yapılır.">+ Öğrenci Ekle</button>
    </div>
    <section class="student-list">
      ${data.students
        .map(
          (student) => `
            <article class="student-card">
              <span class="student-avatar">${initials(student.name)}</span>
              <div style="min-width:0;flex:1">
                <h3>${escapeHtml(student.name)}</h3>
                <p>Veli: ${escapeHtml(student.parent)} • Devam: %${student.attendance}</p>
              </div>
              <span class="badge done">Aktif</span>
            </article>`,
        )
        .join("")}
    </section>`;
  bindDemoActions();
}

function bindDemoActions() {
  app.querySelectorAll("[data-demo-action]").forEach((button) => {
    button.addEventListener("click", () => showToast(button.dataset.demoAction));
  });
}

function render() {
  const renderers = {
    dashboard: renderDashboard,
    calendar: renderCalendar,
    homeworks: renderHomeworks,
    announcements: renderAnnouncements,
    students: renderStudents,
  };
  (renderers[view] || renderDashboard)();
}

document.querySelectorAll("[data-role]").forEach((button) => {
  button.addEventListener("click", () => setRole(button.dataset.role));
});

document.querySelector("#resetDemo").addEventListener("click", () => {
  data = structuredClone(defaultData);
  saveData();
  render();
  showToast("Demo verileri ilk haline döndürüldü.");
});

document.querySelector("#mobileMenu").addEventListener("click", () => {
  document.body.classList.toggle("menu-open");
});

document.querySelector("#sidebarBackdrop").addEventListener("click", () => {
  document.body.classList.remove("menu-open");
});

window.addEventListener("hashchange", () => {
  view = location.hash.replace("#", "") || "dashboard";
  renderNav();
  render();
});

renderNav();
render();
