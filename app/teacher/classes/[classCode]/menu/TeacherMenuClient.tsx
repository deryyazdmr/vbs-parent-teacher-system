"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useState } from "react";
import { ChevronLeft, Plus, Save, Trash2 } from "lucide-react";
import { formatDateStringTR, getTodayDateString } from "@/lib/dateOnly";
import { saveMenuEntriesAction } from "./actions";

type MenuEntry = {
  id: string;
  label: string;
  value: string;
  position: number;
};

type MenuDay = {
  date: string;
  title: string;
  entries: MenuEntry[];
};

type TeacherMenuClientProps = {
  classCode: string;
  className: string;
  initialDays: MenuDay[];
  defaultLabels: string[];
};

type MenuActionState = {
  ok: boolean;
  message: string;
};

const initialActionState: MenuActionState = {
  ok: false,
  message: "",
};

function removePastDays(days: MenuDay[]) {
  const today = getTodayDateString();
  return days.filter((day) => day.date >= today);
}

function getNextDateString(dateString: string) {
  const date = new Date(`${dateString}T00:00:00`);
  date.setDate(date.getDate() + 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatMenuDate(dateString: string) {
  return formatDateStringTR(dateString, {
    day: "numeric",
    month: "long",
    weekday: "long",
    year: "numeric",
  });
}

export default function TeacherMenuClient({
  classCode,
  className,
  initialDays,
  defaultLabels,
}: TeacherMenuClientProps) {
  const classPath = `/teacher/classes/${encodeURIComponent(classCode)}`;
  const [days, setDays] = useState(() => removePastDays(initialDays));
  const [open, setOpen] = useState(false);
  const [startDate, setStartDate] = useState(
    getNextDateString(days[days.length - 1]?.date ?? getTodayDateString())
  );
  const [dayCount, setDayCount] = useState("1");
  const [actionState, formAction, isPending] = useActionState(
    saveMenuEntriesAction,
    initialActionState
  );

  useEffect(() => {
    if (actionState.ok) {
      const timeout = window.setTimeout(() => window.location.reload(), 1400);
      return () => window.clearTimeout(timeout);
    }
  }, [actionState.ok]);

  const payload = useMemo(
    () =>
      JSON.stringify(
        days.flatMap((day) =>
          day.entries.map((entry, index) => ({
            id: entry.id,
            date: day.date,
            title: day.title,
            label: entry.label,
            value: entry.value,
            position: index,
          }))
        )
      ),
    [days]
  );

  const updateDay = (date: string, updater: (day: MenuDay) => MenuDay) => {
    setDays((current) => current.map((day) => (day.date === date ? updater(day) : day)));
  };

  const updateEntry = (
    date: string,
    id: string,
    field: "label" | "value",
    value: string
  ) => {
    updateDay(date, (day) => ({
      ...day,
      entries: day.entries.map((entry) =>
        entry.id === id ? { ...entry, [field]: value } : entry
      ),
    }));
  };

  const updateTitle = (date: string, value: string) => {
    updateDay(date, (day) => ({ ...day, title: value || "Günün Menüsü" }));
  };

  const updateDate = (date: string, value: string) => {
    setDays((current) =>
      current
        .map((day) => (day.date === date ? { ...day, date: value } : day))
        .sort((a, b) => a.date.localeCompare(b.date))
    );
  };

  const removeEntry = (date: string, id: string) => {
    setDays((current) =>
      current
        .map((day) =>
          day.date === date
            ? { ...day, entries: day.entries.filter((entry) => entry.id !== id) }
            : day
        )
        .filter((day) => day.entries.length > 0)
    );
  };

  const removeDay = (date: string) => {
    const dayLabel = formatMenuDate(date);
    if (!window.confirm(`${dayLabel} menüsü komple silinsin mi?`)) return;
    setDays((current) => current.filter((day) => day.date !== date));
  };

  const addRowToDay = (date: string) => {
    updateDay(date, (day) => ({
      ...day,
      entries: [
        ...day.entries,
        {
          id: `draft-${crypto.randomUUID()}`,
          label: "Yeni Satır",
          value: "",
          position: day.entries.length,
        },
      ],
    }));
  };

  const addMultipleDays = () => {
    const requestedCount = Math.min(5, Math.max(1, Number(dayCount) || 1));
    const existingDates = new Set(days.map((day) => day.date));
    const nextDays: MenuDay[] = [];
    let candidateDate = startDate;

    while (nextDays.length < requestedCount) {
      if (!existingDates.has(candidateDate)) {
        nextDays.push({
          date: candidateDate,
          title: "Günün Menüsü",
          entries: defaultLabels.map((label, index) => ({
            id: `draft-${crypto.randomUUID()}`,
            label,
            value: "",
            position: index,
          })),
        });
        existingDates.add(candidateDate);
      }

      candidateDate = getNextDateString(candidateDate);
    }

    setDays((current) => [...current, ...nextDays].sort((a, b) => a.date.localeCompare(b.date)));
    setStartDate(candidateDate);
    setDayCount("1");
    setOpen(false);
  };

  return (
    <main className="teacher-home-page">
      <section className="teacher-home-hero">
        <div className="teacher-hero-top teacher-titlebar menu-titlebar">
          <Link href={classPath} className="teacher-back-link" aria-label="Geri">
            <ChevronLeft size={26} />
          </Link>
          <div>
            <h1>Yemek Menüsü</h1>
            <p>{className}</p>
          </div>
          <button
            type="button"
            className="calendar-add-button"
            aria-label="Yeni gün menüsü ekle"
            onClick={() => setOpen(true)}
          >
            <Plus size={24} />
          </button>
        </div>
      </section>

      <form action={formAction} className="menu-day-list">
        <input type="hidden" name="classCode" value={classCode} />
        <input type="hidden" name="payload" value={payload} />

        <div className="menu-top-actions">
          {actionState.message ? (
            <span
              className={`menu-save-feedback ${actionState.ok ? "success" : "error"}`}
              role="status"
            >
              {actionState.message}
            </span>
          ) : null}
          <button
            type="submit"
            className="settings-dialog-primary menu-save-button"
            disabled={isPending}
          >
            <Save size={18} />
            <span>{isPending ? "Kaydediliyor..." : "Menüyü Kaydet"}</span>
          </button>
        </div>

        {days.map((day, dayIndex) => (
          <section key={`${day.date}-${dayIndex}`} className="teacher-menu-card menu-editor-card">
            <div className="teacher-menu-header menu-day-header">
              <div className="menu-day-meta">
                <input
                  value={day.title}
                  onChange={(event) => updateTitle(day.date, event.target.value)}
                  className="menu-day-title-input"
                  placeholder="Günün Menüsü"
                />
                <label className="menu-day-date-field">
                  <span>{day.date === getTodayDateString() ? "Bugün" : "Tarih"}</span>
                  <input
                    type="date"
                    value={day.date}
                    onChange={(event) => updateDate(day.date, event.target.value)}
                  />
                </label>
                <p>{formatMenuDate(day.date)}</p>
              </div>
              <div className="menu-day-actions">
                <button
                  type="button"
                  className="menu-day-add-row"
                  aria-label="Bu güne satır ekle"
                  onClick={() => addRowToDay(day.date)}
                >
                  <Plus size={18} />
                </button>
                <button
                  type="button"
                  className="menu-day-delete"
                  aria-label="Bu günü sil"
                  onClick={() => removeDay(day.date)}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>

            <div className="menu-editor-list">
              {day.entries.map((entry) => (
                <div key={entry.id} className="menu-editor-row">
                  <input
                    value={entry.label}
                    onChange={(event) =>
                      updateEntry(day.date, entry.id, "label", event.target.value)
                    }
                    className="menu-editor-label"
                    placeholder="Başlık"
                  />
                  <input
                    value={entry.value}
                    onChange={(event) =>
                      updateEntry(day.date, entry.id, "value", event.target.value)
                    }
                    className="menu-editor-value"
                    placeholder="Yemek girin"
                  />
                  <button
                    type="button"
                    className="menu-editor-delete"
                    aria-label="Satırı sil"
                    onClick={() => removeEntry(day.date, entry.id)}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        ))}

        {actionState.message ? (
          <p
            className={`settings-action-message ${actionState.ok ? "success" : "error"}`}
            role="status"
          >
            {actionState.message}
          </p>
        ) : null}

        <button
          type="submit"
          className="settings-dialog-primary menu-save-button"
          disabled={isPending}
        >
          <Save size={18} />
          <span>{isPending ? "Kaydediliyor..." : "Menüyü Kaydet"}</span>
        </button>
      </form>

      {open ? (
        <div className="calendar-modal-backdrop" onClick={() => setOpen(false)}>
          <section
            className="calendar-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="menu-day-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="menu-day-modal-title">Yeni Gün Menüleri</h2>
            <div className="calendar-modal-form">
              <label>
                <span>Başlangıç tarihi</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                />
              </label>

              <label>
                <span>Kaç gün eklensin?</span>
                <select value={dayCount} onChange={(event) => setDayCount(event.target.value)}>
                  <option value="1">1 gün</option>
                  <option value="2">2 gün</option>
                  <option value="3">3 gün</option>
                  <option value="4">4 gün</option>
                  <option value="5">5 gün</option>
                </select>
              </label>

              <div className="calendar-modal-actions">
                <button type="button" onClick={() => setOpen(false)}>
                  İptal
                </button>
                <button type="button" className="primary" onClick={addMultipleDays}>
                  Günleri Ekle
                </button>
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}
