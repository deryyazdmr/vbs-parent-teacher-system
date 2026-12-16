"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Calendar as CalendarIcon,
  Check,
  X,
  Save,
  FileText,
  Loader2,
  Clock,
} from "lucide-react";
import { getClassroomAttendanceData, saveAttendanceAction } from "./actions";
import TeacherBottomNav from "@/components/TeacherBottomNav";
import { getTodayDateString } from "@/lib/dateOnly";

type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE";

type StudentAttendance = {
  id: string;
  fullName: string;
  studentNumber: number;
  status: AttendanceStatus | null;
};

type Props = {
  classroomId: string;
  initialData: {
    classroomName: string;
    students: StudentAttendance[];
  };
};

export default function AttendancePageContent({ classroomId, initialData }: Props) {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [students, setStudents] = useState<StudentAttendance[]>(initialData.students);
  const [classroomName, setClassroomName] = useState(initialData.classroomName);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Formatting the date and day name
  const dateDisplay = useMemo(() => {
    try {
      const [year, month, day] = selectedDate.split("-").map(Number);
      // Create a local date object for display purposes
      const dateObj = new Date(year, month - 1, day);
      
      const dayName = dateObj.toLocaleDateString("tr-TR", { weekday: "long" });
      const fullDate = dateObj.toLocaleDateString("tr-TR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      return { dayName, fullDate };
    } catch {
      return { dayName: "", fullDate: selectedDate };
    }
  }, [selectedDate]);

  // Summary counts
  const stats = useMemo(() => {
    const total = students.length;
    const present = students.filter((s) => s.status === "PRESENT").length;
    const absent = students.filter((s) => s.status === "ABSENT").length;
    return { total, present, absent };
  }, [students]);

  // Fetch data when date changes
  useEffect(() => {
    let isMounted = true;

    async function fetchData() {
      // Don't re-fetch if it's the initial render and initial date match
      // But we must fetch if the user changes the date from today
      setLoading(true);
      setMessage(null);
      try {
        const data = await getClassroomAttendanceData(classroomId, selectedDate);
        if (isMounted) {
          setStudents(data.students);
          setClassroomName(data.classroomName);
        }
      } catch (error) {
        console.error("Fetch error:", error);
        if (isMounted) {
          setMessage({ type: "error", text: "Veriler yüklenirken bir hata oluştu." });
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchData();

    return () => {
      isMounted = false;
    };
  }, [selectedDate, classroomId]);

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id === studentId) {
          return { ...s, status: s.status === status ? null : status };
        }
        return s;
      })
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const records = students
        .filter((s) => s.status !== null)
        .map((s) => ({ studentId: s.id, status: s.status as AttendanceStatus }));

      if (records.length === 0) {
        setMessage({ type: "error", text: "Lütfen en az bir öğrenciyi işaretleyin." });
        setSaving(false);
        return;
      }

      await saveAttendanceAction(classroomId, selectedDate, records);
      setMessage({ type: "success", text: "Yoklama başarıyla kaydedildi." });

      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error("Save error:", error);
      setMessage({ type: "error", text: "Kaydedilirken bir hata oluştu." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="attendance-page">
      {/* Header */}
      <header className="attendance-header">
        <button onClick={() => router.back()} className="back-btn">
          <ChevronLeft size={24} />
        </button>
        <div className="header-titles">
          <h1>Yoklama</h1>
          <p>{classroomName}</p>
        </div>
      </header>

      <main className="attendance-main">
        {/* Date Selector */}
        <div className="date-selector-wrapper">
          <div className="date-input-container">
            <CalendarIcon size={20} className="date-icon" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="date-input"
            />
          </div>
          <div className="date-display-row">
            <div className="date-display-text">
              <Clock size={16} />
              <span>{dateDisplay.fullDate}, {dateDisplay.dayName}</span>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="summary-grid">
          <div className="summary-card total">
            <span className="summary-count">{stats.total}</span>
            <span className="summary-label">Toplam</span>
          </div>
          <div className="summary-card present">
            <span className="summary-count">{stats.present}</span>
            <span className="summary-label">Var</span>
          </div>
          <div className="summary-card absent">
            <span className="summary-count">{stats.absent}</span>
            <span className="summary-label">Yok</span>
          </div>
        </div>

        {/* Status Message */}
        {message && (
          <div className={`status-banner ${message.type}`}>
            {message.text}
          </div>
        )}

        {/* Student List */}
        <div className="attendance-list">
          {loading ? (
            <div className="loading-state">
              <Loader2 className="animate-spin" size={32} />
              <p>Veriler güncelleniyor...</p>
            </div>
          ) : students.length === 0 ? (
            <div className="empty-state">
              <p>Bu sınıfta kayıtlı öğrenci bulunamadı.</p>
            </div>
          ) : (
            students.map((student) => (
              <div key={student.id} className="attendance-student-card">
                <div className="student-info">
                  <span className="student-no">{student.studentNumber}</span>
                  <span className="student-name">{student.fullName}</span>
                </div>
                <div className="student-actions">
                  <button
                    onClick={() => handleStatusChange(student.id, "PRESENT")}
                    className={`action-btn var ${
                      student.status === "PRESENT" ? "active" : ""
                    }`}
                    aria-label="Var"
                  >
                    <Check size={20} />
                  </button>
                  <button
                    onClick={() => handleStatusChange(student.id, "ABSENT")}
                    className={`action-btn yok ${
                      student.status === "ABSENT" ? "active" : ""
                    }`}
                    aria-label="Yok"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      {/* Sticky Footer Actions */}
      <footer className="attendance-footer">
        <button
          onClick={handleSave}
          disabled={saving || loading}
          className="save-btn"
        >
          {saving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
          <span>Yoklamayı Kaydet</span>
        </button>
        <button className="report-btn">
          <FileText size={20} />
          <span>Rapor Al</span>
        </button>
      </footer>

      <TeacherBottomNav />
    </div>
  );
}
