"use client";

import { useState } from "react";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { updateHomeworkDueDateAction } from "../actions";

const monthNames = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
];

const dayNames = ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pa"];

function toDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toInputDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(value: string) {
  return toDate(value).toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export default function HomeworkDueDateForm({
  classCode,
  homeworkId,
  initialDueDate,
  returnTo,
}: {
  classCode: string;
  homeworkId: string;
  initialDueDate: string;
  returnTo: string;
}) {
  const [date, setDate] = useState(initialDueDate);
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const selected = toDate(initialDueDate);
    return new Date(selected.getFullYear(), selected.getMonth(), 1);
  });

  const firstDay = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const gridStart = new Date(firstDay);
  gridStart.setDate(firstDay.getDate() - startOffset);

  const days = Array.from({ length: 42 }, (_, index) => {
    const day = new Date(gridStart);
    day.setDate(gridStart.getDate() + index);
    return day;
  });

  const today = toInputDate(new Date());

  return (
    <form
      action={updateHomeworkDueDateAction.bind(null, classCode, homeworkId)}
      className="homework-header-date-form"
    >
      <label>Son Tarih:</label>
      <input type="hidden" name="dueDate" value={date} />
      <input type="hidden" name="returnTo" value={returnTo} />

      <div className="attendance-date-picker homework-date-picker">
        <button
          type="button"
          className="attendance-date-trigger homework-date-trigger"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
        >
          <Calendar size={16} />
          <span>{formatDisplayDate(date)}</span>
          <ChevronDown size={15} />
        </button>

        {open && (
          <div className="attendance-calendar-popover homework-calendar-popover">
            <div className="attendance-calendar-head">
              <strong>
                {monthNames[visibleMonth.getMonth()]} {visibleMonth.getFullYear()}
              </strong>
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setVisibleMonth(
                      (current) => new Date(current.getFullYear(), current.getMonth() - 1, 1)
                    )
                  }
                  aria-label="Önceki ay"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setVisibleMonth(
                      (current) => new Date(current.getFullYear(), current.getMonth() + 1, 1)
                    )
                  }
                  aria-label="Sonraki ay"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            <div className="attendance-calendar-weekdays">
              {dayNames.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>

            <div className="attendance-calendar-grid">
              {days.map((day) => {
                const dayValue = toInputDate(day);
                const isSelected = dayValue === date;
                const isOtherMonth = day.getMonth() !== visibleMonth.getMonth();
                const isToday = dayValue === today;

                return (
                  <button
                    key={dayValue}
                    type="button"
                    className={[
                      isSelected ? "selected" : "",
                      isToday ? "today" : "",
                      isOtherMonth ? "muted" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onClick={() => {
                      setDate(dayValue);
                      setOpen(false);
                    }}
                  >
                    {day.getDate()}
                  </button>
                );
              })}
            </div>

            <div className="attendance-calendar-foot">
              <button
                type="button"
                onClick={() => {
                  setDate(today);
                  setVisibleMonth(toDate(today));
                  setOpen(false);
                }}
              >
                Bugün
              </button>
            </div>
          </div>
        )}
      </div>

      <button type="submit">Kaydet</button>
    </form>
  );
}
