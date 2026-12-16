"use client";

import type { MouseEvent } from "react";
import { useMemo, useState } from "react";
import { Check, X, Clock, Edit2, Save, Search, Filter, CheckSquare } from "lucide-react";

const QUICK_FEEDBACKS = ["Başarılı", "Eksik", "Geç teslim"];

function parseGradeValue(grade: string | null) {
  if (!grade) return null;

  const normalized = grade.trim().replace(",", ".");
  if (!normalized) return null;

  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

type Submission = {
  id: string;
  student: {
    name: string;
  };
  status: "PENDING" | "COMPLETED" | "NOT_COMPLETED";
  grade: string | null;
  feedback: string | null;
};

type SubmissionListProps = {
  homeworkId: string;
  initialSubmissions: Submission[];
};

export default function SubmissionList({ homeworkId, initialSubmissions }: SubmissionListProps) {
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState({ grade: "", feedback: "" });
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"ALL" | "PENDING" | "COMPLETED" | "NOT_COMPLETED">("ALL");
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [selectionMode, setSelectionMode] = useState(false);
  const [bulkFeedback, setBulkFeedback] = useState("");
  const [savingBulk, setSavingBulk] = useState<null | "COMPLETED" | "NOT_COMPLETED" | "PENDING">(null);
  const [savingSingle, setSavingSingle] = useState<Record<string, boolean>>({});

  const stats = useMemo(() => {
    const total = submissions.length;
    const pending = submissions.filter((s: Submission) => s.status === "PENDING").length;
    const completed = submissions.filter((s: Submission) => s.status === "COMPLETED").length;
    const notCompleted = submissions.filter((s: Submission) => s.status === "NOT_COMPLETED").length;
    return { total, pending, completed, notCompleted };
  }, [submissions]);

  const classAverage = useMemo(() => {
    const grades = submissions
      .map((submission) => parseGradeValue(submission.grade))
      .filter((grade): grade is number => grade !== null);

    if (grades.length === 0) {
      return {
        gradedCount: 0,
        value: null as string | null,
      };
    }

    const average = grades.reduce((total, grade) => total + grade, 0) / grades.length;

    return {
      gradedCount: grades.length,
      value: new Intl.NumberFormat("tr-TR", {
        maximumFractionDigits: 1,
        minimumFractionDigits: Number.isInteger(average) ? 0 : 1,
      }).format(average),
    };
  }, [submissions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return submissions.filter((s: Submission) => {
      if (filter !== "ALL" && s.status !== filter) return false;
      if (!q) return true;
      return s.student.name.toLowerCase().includes(q);
    });
  }, [submissions, query, filter]);

  const patchSubmission = async (id: string, payload: { status?: string; grade?: string | null; feedback?: string | null }) => {
    const res = await fetch(`/api/teacher/homeworks/${homeworkId}/submissions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error("Güncelleme başarısız.");
    return res.json();
  };

  const handleStatusUpdate = async (id: string, currentStatus: string, newStatus: string) => {
    const updatedStatus = currentStatus === newStatus ? "PENDING" : newStatus;
    setSavingSingle((p) => ({ ...p, [id]: true }));
      setSubmissions((prev) => prev.map((s) => (s.id === id ? { ...s, status: updatedStatus as Submission["status"] } : s)));
    try {
      await patchSubmission(id, { status: updatedStatus });
    } catch (error) {
      console.error("Status update failed:", error);
      setSubmissions((prev) => prev.map((s) => (s.id === id ? { ...s, status: currentStatus as Submission["status"] } : s)));
    } finally {
      setSavingSingle((p) => ({ ...p, [id]: false }));
    }
  };

  const startEditing = (s: Submission) => {
    setEditingId(s.id);
    setEditValues({ grade: s.grade || "", feedback: s.feedback || "" });
  };

  const saveEdit = async (id: string) => {
    const submission = submissions.find(s => s.id === id);
    if (!submission) return;

    const nextStatus = editValues.grade.trim() ? "COMPLETED" : submission.status;
    const nextValues = {
      grade: editValues.grade || null,
      feedback: editValues.feedback || null,
      status: nextStatus as Submission["status"],
    };

    setSubmissions(prev => prev.map(s => s.id === id ? { ...s, ...nextValues } : s));
    setEditingId(null);

    try {
      await patchSubmission(id, nextValues);
    } catch (error) {
      console.error("Save failed:", error);
      setSubmissions(prev => prev.map(s => s.id === id ? submission : s));
    }
  };

  const toggleSelected = (id: string) => {
    setSelected((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const selectedIds = useMemo(() => Object.keys(selected).filter((k) => selected[k]), [selected]);
  const filteredIds = useMemo(() => filtered.map((s) => s.id), [filtered]);
  const allFilteredSelected = filteredIds.length > 0 && filteredIds.every((id) => selected[id]);
  const hasSelection = selectedIds.length > 0;

  const toggleSelectionMode = () => {
    setSelectionMode((current) => {
      if (current) setSelected({});
      return !current;
    });
  };

  const toggleSelectAll = () => {
    setSelectionMode(true);
    setSelected((current) => {
      if (allFilteredSelected) {
        const next = { ...current };
        filteredIds.forEach((id) => {
          delete next[id];
        });
        return next;
      }

      return filteredIds.reduce<Record<string, boolean>>(
        (next, id) => ({ ...next, [id]: true }),
        { ...current }
      );
    });
  };

  const clearSelection = () => {
    setSelected({});
  };

  const handleCardSelect = (event: MouseEvent<HTMLDivElement>, id: string) => {
    const target = event.target as HTMLElement;
    if (target.closest("button, a, input, select, textarea, label")) return;

    setSelectionMode(true);
    toggleSelected(id);
  };

  const setBulkStatus = async (status: "COMPLETED" | "NOT_COMPLETED" | "PENDING") => {
    if (selectedIds.length === 0) return;
    setSavingBulk(status);
    const prev = submissions;
    setSubmissions((p) => p.map((s) => (selected[s.id] ? { ...s, status } : s)));
    try {
      for (const id of selectedIds) {
        await patchSubmission(id, { status });
      }
    } catch (e) {
      setSubmissions(prev);
      console.error(e);
    } finally {
      setSavingBulk(null);
    }
  };

  const applyBulkFeedback = async () => {
    const feedback = bulkFeedback.trim();
    if (selectedIds.length === 0 || !feedback) return;

    const prev = submissions;
    setSubmissions((current) =>
      current.map((s) => (selected[s.id] ? { ...s, feedback } : s))
    );

    try {
      for (const id of selectedIds) {
        await patchSubmission(id, { feedback });
      }
      setBulkFeedback("");
    } catch (error) {
      setSubmissions(prev);
      console.error(error);
    }
  };

  return (
    <div className="submissions-list">
      <div className="submissions-toolbar">
        <div className="homework-average-summary" aria-live="polite">
          <span>Sınıf Ortalaması</span>
          <strong>{classAverage.value ?? "-"}</strong>
          <small>Bu ödevde not girilen {classAverage.gradedCount} öğrenci</small>
        </div>

        <div className="submissions-search">
          <Search size={18} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Öğrenci ara..."
            className="submissions-search-input"
          />
        </div>

        <div className="submissions-filter">
          <Filter size={18} />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as typeof filter)}
            className="submissions-filter-select"
          >
            <option value="ALL">Tümü ({stats.total})</option>
            <option value="PENDING">Bekliyor ({stats.pending})</option>
            <option value="COMPLETED">Yapıldı ({stats.completed})</option>
            <option value="NOT_COMPLETED">Yapılmadı ({stats.notCompleted})</option>
          </select>
        </div>

        <div className="submissions-bulk">
          <button type="button" className="selection-mode-btn" onClick={toggleSelectionMode}>
            {selectionMode ? "Seçimi Kapat" : "Seçim Modu"}
          </button>
          {selectionMode && (
            <label className="select-all-control">
              <input
                type="checkbox"
                checked={allFilteredSelected}
                onChange={toggleSelectAll}
              />
              <span>Tümünü seç</span>
            </label>
          )}
          <span className="bulk-count">
            <CheckSquare size={16} /> Seçili: {selectedIds.length}
          </span>
          {hasSelection && (
            <button type="button" className="bulk-clear-btn" onClick={clearSelection}>
              Temizle
            </button>
          )}
          <button
            type="button"
            className="bulk-btn completed"
            disabled={selectedIds.length === 0 || savingBulk !== null}
            onClick={() => setBulkStatus("COMPLETED")}
          >
            Yapıldı
          </button>
          <button
            type="button"
            className="bulk-btn failed"
            disabled={selectedIds.length === 0 || savingBulk !== null}
            onClick={() => setBulkStatus("NOT_COMPLETED")}
          >
            Yapılmadı
          </button>
          <button
            type="button"
            className="bulk-btn ghost"
            disabled={selectedIds.length === 0 || savingBulk !== null}
            onClick={() => setBulkStatus("PENDING")}
          >
            Bekliyor
          </button>
          <div className="bulk-feedback">
            <input
              type="text"
              value={bulkFeedback}
              onChange={(event) => setBulkFeedback(event.target.value)}
              placeholder="Toplu geri bildirim yaz"
              disabled={!hasSelection}
            />
            <button
              type="button"
              onClick={applyBulkFeedback}
              disabled={!hasSelection || !bulkFeedback.trim()}
            >
              Uygula
            </button>
          </div>
        </div>
      </div>

      {filtered.map((s) => (
        <div
          key={s.id}
          className={`submission-item status-${s.status.toLowerCase()} ${selected[s.id] ? "is-selected" : ""}`}
          onClick={(event) => handleCardSelect(event, s.id)}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setSelectionMode(true);
              toggleSelected(s.id);
            }
          }}
        >
          <div className="submission-left">
            <div className="student-info">
              <span className="student-avatar">{s.student.name.charAt(0)}</span>
              <span className="student-name">{s.student.name}</span>
            </div>
            
            <div className="status-badge">
              {s.status === "COMPLETED" && <span className="completed-label"><Check size={12}/> Tamamlandı</span>}
              {s.status === "NOT_COMPLETED" && <span className="failed-label"><X size={12}/> Yapılmadı</span>}
              {s.status === "PENDING" && <span className="pending-label"><Clock size={12}/> Bekliyor</span>}
            </div>
          </div>

          <div className="submission-middle">
            {editingId === s.id ? (
              <div className="edit-fields">
                <input 
                  type="text" 
                  placeholder="Not" 
                  value={editValues.grade} 
                  onChange={(e) => setEditValues({...editValues, grade: e.target.value})}
                  className="edit-input grade-input"
                />
                <input 
                  type="text" 
                  placeholder="Geri bildirim..." 
                  value={editValues.feedback} 
                  onChange={(e) => setEditValues({...editValues, feedback: e.target.value})}
                  className="edit-input feedback-input"
                />
                <div className="quick-feedbacks">
                  {QUICK_FEEDBACKS.map((feedback) => (
                    <button
                      key={feedback}
                      type="button"
                      className="quick-feedback-btn"
                      onClick={() => setEditValues((current) => ({ ...current, feedback }))}
                    >
                      {feedback}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="view-fields">
                {s.grade && <span className="grade-box">{s.grade}</span>}
                {s.feedback && <p className="feedback-text">{s.feedback}</p>}
              </div>
            )}
          </div>

          <div className="submission-actions">
            {selectionMode ? (
              <label className="submission-select">
                <input type="checkbox" checked={!!selected[s.id]} onChange={() => toggleSelected(s.id)} />
                <span>Seç</span>
              </label>
            ) : (
              <button
                type="button"
                className="selection-row-btn"
                onClick={() => {
                  setSelectionMode(true);
                  setSelected((current) => ({ ...current, [s.id]: true }));
                }}
              >
                Seç
              </button>
            )}

            <div className="status-toggles">
              <button 
                onClick={() => handleStatusUpdate(s.id, s.status, "COMPLETED")}
                className={`toggle-btn tick ${s.status === "COMPLETED" ? "active" : ""}`}
                title="Tamamlandı"
                disabled={!!savingSingle[s.id]}
              >
                <Check size={18} />
              </button>
              <button 
                onClick={() => handleStatusUpdate(s.id, s.status, "NOT_COMPLETED")}
                className={`toggle-btn cross ${s.status === "NOT_COMPLETED" ? "active" : ""}`}
                title="Tamamlanmadı"
                disabled={!!savingSingle[s.id]}
              >
                <X size={18} />
              </button>
            </div>

            {editingId === s.id ? (
              <button onClick={() => saveEdit(s.id)} className="action-btn save" title="Kaydet">
                <Save size={18} />
              </button>
            ) : (
              <button onClick={() => startEditing(s)} className="action-btn edit" title="Düzenle">
                <Edit2 size={18} />
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
