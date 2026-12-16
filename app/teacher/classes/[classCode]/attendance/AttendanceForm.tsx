"use client";

import { useState } from "react";
import { Check, X, Calendar, ChevronLeft, ChevronDown, ChevronLeft as MonthLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { saveAttendanceAction } from "./actions";
import { getTodayDateString } from "@/lib/dateOnly";
import { toast } from "@/lib/toast";

type Student = {
  id: string;
  name: string;
};

type AttendanceFormProps = {
  classCode: string;
  className: string;
  students: Student[];
  initialAttendance: Record<string, "PRESENT" | "ABSENT" | "LATE">;
};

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
  const date = toDate(value);
  return date.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function AttendanceDatePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const selectedDate = toDate(value);
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(
    new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
  );

  const firstDay = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const gridStart = new Date(firstDay);
  gridStart.setDate(firstDay.getDate() - startOffset);

  const days = Array.from({ length: 42 }, (_, index) => {
    const day = new Date(gridStart);
    day.setDate(gridStart.getDate() + index);
    return day;
  });

  const changeMonth = (offset: number) => {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  };

  return (
    <div className="attendance-date-picker">
      <button
        type="button"
        className="attendance-date-trigger"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
      >
        <Calendar size={18} />
        <span>{formatDisplayDate(value)}</span>
        <ChevronDown size={16} />
      </button>

      {open && (
        <div className="attendance-calendar-popover">
          <div className="attendance-calendar-head">
            <strong>
              {monthNames[visibleMonth.getMonth()]} {visibleMonth.getFullYear()}
            </strong>
            <div>
              <button type="button" onClick={() => changeMonth(-1)} aria-label="Önceki ay">
                <MonthLeft size={18} />
              </button>
              <button type="button" onClick={() => changeMonth(1)} aria-label="Sonraki ay">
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
              const isSelected = dayValue === value;
              const isOtherMonth = day.getMonth() !== visibleMonth.getMonth();
              const isToday = dayValue === getTodayDateString();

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
                    onChange(dayValue);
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
                onChange(getTodayDateString());
                setVisibleMonth(toDate(getTodayDateString()));
                setOpen(false);
              }}
            >
              Bugün
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AttendanceForm({
  classCode,
  className,
  students,
  initialAttendance,
}: AttendanceFormProps) {
  const [date, setDate] = useState(getTodayDateString());
  const [attendance, setAttendance] = useState<Record<string, "PRESENT" | "ABSENT" | "LATE">>(
    initialAttendance
  );
  const [isSaving, setIsSaving] = useState(false);

  const handleStatusChange = (studentId: string, status: "PRESENT" | "ABSENT") => {
     setAttendance(prev => ({
        ...prev,
        [studentId]: status
     }));
  }

  const presentCount = Object.values(attendance).filter((s) => s === "PRESENT").length;
  const absentCount = Object.values(attendance).filter((s) => s === "ABSENT").length;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const data = students.map((s) => ({
        studentId: s.id,
        status: attendance[s.id] || "PRESENT",
      }));
      await saveAttendanceAction(classCode, date, data);
      toast.success("Yoklama başarıyla kaydedildi!");
    } catch {
      toast.error("Yoklama kaydedilirken bir hata oluştu!");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="module-page">
      <header className="module-header">
        <div className="module-header-top">
          <Link href={`/teacher/classes/${classCode}`} className="module-back-btn">
            <ChevronLeft size={28} />
          </Link>
          <div className="module-title-group">
            <h1>Yoklama</h1>
            <p>{className}</p>
          </div>
        </div>

        <div className="module-date-bar">
          <AttendanceDatePicker value={date} onChange={setDate} />
        </div>
      </header>

      <section className="stats-container">
        <div className="stats-box">
          <strong>{students.length}</strong>
          <span>Toplam</span>
        </div>
        <div className="stats-box green">
          <strong>{presentCount}</strong>
          <span>Var</span>
        </div>
        <div className="stats-box red">
          <strong>{absentCount}</strong>
          <span>Yok</span>
        </div>
      </section>

      <section className="student-list">
        {students.map((student, index) => (
          <div key={student.id} className="student-card">
            <div className="student-number">{index + 1}</div>
            <div className="student-info">
              <strong>{student.name}</strong>
            </div>
            <div className="attendance-actions">
              <button
                onClick={() => handleStatusChange(student.id, "PRESENT")}
                className={`status-btn present ${attendance[student.id] === "PRESENT" ? "active" : ""}`}
              >
                <Check />
              </button>
              <button
                onClick={() => handleStatusChange(student.id, "ABSENT")}
                className={`status-btn absent ${attendance[student.id] === "ABSENT" ? "active" : ""}`}
              >
                <X />
              </button>
            </div>
          </div>
        ))}
      </section>

      <div className="p-4">
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="primary-button teacher-button"
        >
          {isSaving ? "Kaydediliyor..." : "Yoklamayı Kaydet"}
        </button>
      </div>
    </div>
  );
}
