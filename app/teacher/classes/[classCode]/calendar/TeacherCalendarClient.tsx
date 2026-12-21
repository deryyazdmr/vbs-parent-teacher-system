"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Calendar, ChevronLeft, Plus } from "lucide-react";

type CalendarEvent = {
  id: string;
  title: string;
  date: string;
  description: string;
  subjectName: string;
};

type TeacherCalendarClientProps = {
  classCode: string;
  className: string;
  events: CalendarEvent[];
  initialMonth: string;
};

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
  events,
  initialMonth,
}: TeacherCalendarClientProps) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(initialMonth);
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
          <Link
            href={`${classPath}/homeworks/new`}
            className="calendar-add-button"
            aria-label="Yeni ödev oluştur"
          >
            <Plus size={26} />
          </Link>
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
        <span className="exam">Yayınlanmış ödevler</span>
      </section>
      <section className="calendar-event-list">
        {visibleEvents.length === 0 ? (
          <div className="calendar-empty-state">Bu ay için kayıtlı etkinlik yok.</div>
        ) : (
          visibleEvents.map((event) => (
            <article key={event.id} className="calendar-event-card">
              <div className="calendar-date-chip exam">
                <strong>{formatDay(event.date)}</strong>
                <span>{formatMonth(event.date)}</span>
              </div>
              <div>
                <h2>{event.title}</h2>
                <p>{event.description || "Açıklama eklenmedi."}</p>
                <small>{event.subjectName} - {formatEventDate(event.date)}</small>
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
                    <span className="exam">Ödev</span>
                    <h3>{event.title}</h3>
                    <p>{event.description || "Açıklama eklenmedi."}</p>
                    <small>{event.subjectName}</small>
                  </article>
                ))}
              </div>
            ) : (
              <p className="calendar-detail-empty">Bu tarihte kayıtlı etkinlik yok.</p>
            )}
          </section>
        </div>
      )}

    </main>
  );
}
