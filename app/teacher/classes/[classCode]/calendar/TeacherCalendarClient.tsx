"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Calendar,
  ChevronLeft,
  ClipboardCheck,
  Home,
  MessageCircle,
  Plus,
  Settings,
} from "lucide-react";

type CalendarEvent = {
  id: string;
  type: "Sınav" | "Etkinlik" | "Toplantı";
  title: string;
  date: string;
  time: string;
  location: string;
  description: string;
};

type TeacherCalendarClientProps = {
  classCode: string;
  className: string;
};

const initialEvents: CalendarEvent[] = [
  {
    id: "math-exam",
    type: "Sınav",
    title: "Matematik Sınavı",
    date: "2026-03-05",
    time: "09:30",
    location: "Sınıf",
    description: "Matematik sınavı",
  },
  {
    id: "parent-meeting",
    type: "Etkinlik",
    title: "Veli Toplantısı",
    date: "2026-03-08",
    time: "14:00",
    location: "Toplantı Salonu",
    description: "Aylık veli toplantısı",
  },
  {
    id: "library",
    type: "Sınav",
    title: "Kitap Okuma Kontrolü",
    date: "2026-03-10",
    time: "10:30",
    location: "Sınıf",
    description: "Okuma etkinliği değerlendirmesi",
  },
];

function formatDay(dateValue: string) {
  return new Date(`${dateValue}T00:00:00`).toLocaleDateString("tr-TR", {
    day: "numeric",
  });
}

function formatMonth(dateValue: string) {
  return new Date(`${dateValue}T00:00:00`).toLocaleDateString("tr-TR", {
    month: "short",
  });
}

function formatEventDate(dateValue: string) {
  return new Date(`${dateValue}T00:00:00`).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    weekday: "long",
  });
}

function formatMonthLabel(monthValue: string) {
  return new Date(`${monthValue}-01T00:00:00`).toLocaleDateString("tr-TR", {
    month: "long",
    year: "numeric",
  });
}

function formatDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function shiftMonth(monthValue: string, amount: number) {
  const [year, month] = monthValue.split("-").map(Number);
  const date = new Date(year, month - 1 + amount, 1);
  return formatDateKey(date).slice(0, 7);
}

function getCalendarDays(monthValue: string) {
  const [year, month] = monthValue.split("-").map(Number);
  const firstDay = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const leadingEmptyDays = (firstDay.getDay() + 6) % 7;

  return [
    ...Array.from({ length: leadingEmptyDays }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => {
      const day = index + 1;
      return {
        day,
        date: `${monthValue}-${String(day).padStart(2, "0")}`,
      };
    }),
  ];
}

export default function TeacherCalendarClient({
  classCode,
  className,
}: TeacherCalendarClientProps) {
  const [open, setOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [events, setEvents] = useState(initialEvents);
  const [selectedMonth, setSelectedMonth] = useState("2026-03");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const classPath = `/teacher/classes/${encodeURIComponent(classCode)}`;

  const visibleEvents = useMemo(
    () =>
      events
        .filter((event) => event.date.startsWith(selectedMonth))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [events, selectedMonth]
  );

  const eventsByDate = useMemo(() => {
    return events.reduce<Record<string, CalendarEvent[]>>((grouped, event) => {
      grouped[event.date] = [...(grouped[event.date] ?? []), event];
      return grouped;
    }, {});
  }, [events]);

  const calendarDays = useMemo(
    () => getCalendarDays(selectedMonth),
    [selectedMonth]
  );

  const selectedDateEvents = selectedDate ? eventsByDate[selectedDate] ?? [] : [];

  const selectMonth = (monthValue: string) => {
    setSelectedMonth(monthValue);
    setSelectedDate(null);
  };

  const openDateDetails = (date: string) => {
    setSelectedDate(date);
    setCalendarOpen(false);
  };

  const returnToMonthCalendar = () => {
    setSelectedDate(null);
    setCalendarOpen(true);
  };

  const handleSubmit = (formData: FormData) => {
    const title = String(formData.get("title") || "").trim();
    const date = String(formData.get("date") || "").trim();

    if (!title || !date) return;

    setEvents((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        type: String(formData.get("type") || "Sınav") as CalendarEvent["type"],
        title,
        date,
        time: String(formData.get("time") || "").trim(),
        location: String(formData.get("location") || "").trim(),
        description: String(formData.get("description") || "").trim(),
      },
    ]);
    setSelectedMonth(date.slice(0, 7));
    setSelectedDate(date);
    setOpen(false);
  };

  return (
    <main className="calendar-page">
      <header className="calendar-header">
        <div className="calendar-titlebar">
          <Link href={classPath} className="calendar-back-button" aria-label="Geri">
            <ChevronLeft size={26} />
          </Link>
          <div>
            <h1>Takvim</h1>
            <p>{className}</p>
          </div>
          <button
            type="button"
            className="calendar-add-button"
            aria-label="Yeni etkinlik ekle"
            onClick={() => setOpen(true)}
          >
            <Plus size={26} />
          </button>
        </div>
      </header>

      <div className="calendar-picker-wrap">
          <button
            type="button"
            className="calendar-month-select"
            aria-expanded={calendarOpen}
            onClick={() => setCalendarOpen((current) => !current)}
          >
            <span>{formatMonthLabel(selectedMonth)}</span>
            <Calendar size={28} strokeWidth={2.4} />
          </button>

          {calendarOpen && (
            <div
              className="calendar-picker-backdrop"
              onClick={() => setCalendarOpen(false)}
            >
            <section
              className="calendar-picker-panel"
              aria-label="Ay takvimi"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="calendar-picker-toolbar">
                <button
                  type="button"
                  onClick={() => selectMonth(shiftMonth(selectedMonth, -1))}
                >
                  <ChevronLeft size={18} />
                  <span>Önceki</span>
                </button>
                <strong>{formatMonthLabel(selectedMonth)}</strong>
                <button
                  type="button"
                  onClick={() => selectMonth(shiftMonth(selectedMonth, 1))}
                >
                  <span>Sonraki</span>
                  <ChevronLeft size={18} className="calendar-next-icon" />
                </button>
              </div>

              <div className="calendar-weekdays">
                {["Pzt", "Sal", "Çrş", "Prş", "Cum", "Cmt", "Paz"].map((day) => (
                  <span key={day}>{day}</span>
                ))}
              </div>

              <div className="calendar-day-grid">
                {calendarDays.map((calendarDay, index) =>
                  calendarDay ? (
                    <button
                      key={calendarDay.date}
                      type="button"
                      className={[
                        "calendar-day-button",
                        selectedDate === calendarDay.date ? "selected" : "",
                        eventsByDate[calendarDay.date] ? "has-event" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      onClick={() => openDateDetails(calendarDay.date)}
                    >
                      <span>{calendarDay.day}</span>
                      {eventsByDate[calendarDay.date] && (
                        <i aria-label={`${eventsByDate[calendarDay.date].length} olay var`} />
                      )}
                    </button>
                  ) : (
                    <span key={`empty-${index}`} className="calendar-day-empty" />
                  )
                )}
              </div>

            </section>
            </div>
          )}
        </div>

      <section className="calendar-legend">
        <span className="exam">Sınavlar</span>
        <span className="event">Etkinlikler</span>
      </section>
      <section className="calendar-event-list">
        {visibleEvents.length === 0 ? (
          <div className="calendar-empty-state">Bu ay için kayıtlı etkinlik yok.</div>
        ) : (
          visibleEvents.map((event) => (
            <article key={event.id} className="calendar-event-card">
              <div className={`calendar-date-chip ${event.type === "Etkinlik" ? "event" : "exam"}`}>
                <strong>{formatDay(event.date)}</strong>
                <span>{formatMonth(event.date)}</span>
              </div>
              <div>
                <h2>{event.title}</h2>
                <p>{event.description || `${formatEventDate(event.date)} etkinliği`}</p>
                <small>
                  {formatEventDate(event.date)}
                  {event.time ? ` - ${event.time}` : ""}
                </small>
              </div>
            </article>
          ))
        )}
      </section>

      {selectedDate && (
        <div
          className="calendar-detail-backdrop"
          onClick={() => setSelectedDate(null)}
        >
          <section
            className="calendar-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="calendar-detail-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="calendar-detail-back"
              aria-label="Ay takvimine dön"
              onClick={returnToMonthCalendar}
            >
              <ChevronLeft size={22} />
            </button>

            <span className="calendar-detail-date">{formatEventDate(selectedDate)}</span>
            <h2 id="calendar-detail-title">Etkinlik Ayrıntıları</h2>

            {selectedDateEvents.length > 0 ? (
              <div className="calendar-detail-list">
                {selectedDateEvents.map((event) => (
                  <article key={event.id}>
                    <span className={event.type === "Etkinlik" ? "event" : "exam"}>
                      {event.type}
                    </span>
                    <h3>{event.title}</h3>
                    <p>{event.description || event.location || "Açıklama eklenmedi."}</p>
                    <small>
                      {event.time || "Saat belirtilmedi"}
                      {event.location ? ` - ${event.location}` : ""}
                    </small>
                  </article>
                ))}
              </div>
            ) : (
              <p className="calendar-detail-empty">Bu tarihte kayıtlı etkinlik yok.</p>
            )}
          </section>
        </div>
      )}

      {open && (
        <div className="calendar-modal-backdrop">
          <section
            className="calendar-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="calendar-modal-title"
          >
            <h2 id="calendar-modal-title">Yeni Etkinlik Ekle</h2>
            <form action={handleSubmit} className="calendar-modal-form">
              <label>
                <span>Etkinlik Türü</span>
                <select name="type" defaultValue="Sınav">
                  <option>Sınav</option>
                  <option>Etkinlik</option>
                  <option>Toplantı</option>
                </select>
              </label>

              <label>
                <span>Başlık</span>
                <input name="title" placeholder="Etkinlik başlığı" />
              </label>

              <label>
                <span>Tarih</span>
                <input name="date" type="date" />
              </label>

              <label>
                <span>Saat</span>
                <input name="time" type="time" />
              </label>

              <label>
                <span>Konum</span>
                <input name="location" placeholder="Etkinlik yeri" />
              </label>

              <label>
                <span>Açıklama</span>
                <textarea name="description" rows={4} placeholder="Etkinlik açıklaması" />
              </label>

              <div className="calendar-modal-actions">
                <button type="button" className="cancel" onClick={() => setOpen(false)}>
                  İptal
                </button>
                <button type="submit" className="save">
                  Kaydet
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

    </main>
  );
}
