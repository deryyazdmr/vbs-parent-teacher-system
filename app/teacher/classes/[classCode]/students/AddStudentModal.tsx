"use client";

import React, { useState, useRef } from "react";
import { X, UserPlus, Camera, Upload, Loader2, Check } from "lucide-react";
import { addStudentAction, bulkAddStudentsAction } from "./actions";
import { toast } from "@/lib/toast";

type AddStudentModalProps = {
  isOpen: boolean;
  onClose: () => void;
  classCode: string;
};

type ViewMode = "select" | "manual" | "ocr";

export default function AddStudentModal({
  isOpen,
  onClose,
  classCode,
}: AddStudentModalProps) {
  const [mode, setMode] = useState<ViewMode>("select");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [ocrResult, setOcrResult] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleOcrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setMode("ocr");

    // Simulate OCR processing with high-fidelity names
    setTimeout(() => {
      setOcrResult(["Ahmet Yılmaz", "Zeynep Demir", "Mustafa Kaya", "Elif Şahin", "Ömer Özkan", "Merve Aydın", "Burak Çelik"]);
      setIsProcessing(false);
    }, 2800);
  };

  const handleBulkAdd = async () => {
    setIsSaving(true);
    try {
      await bulkAddStudentsAction(classCode, ocrResult);
      toast.success("Öğrenciler başarıyla sınıfa eklendi!");
      handleClose();
    } catch (error) {
      console.error(error);
      toast.error("Öğrenciler eklenirken bir hata oluştu!");
    } finally {
      setIsSaving(false);
    }
  };

  const handleBack = () => {
    setMode("select");
    setOcrResult([]);
    setIsProcessing(false);
  };

  const handleClose = () => {
    setMode("select");
    setOcrResult([]);
    setIsProcessing(false);
    onClose();
  };

  return (
    <div className="parent-homework-modal-backdrop" style={{ zIndex: 9999 }}>
      <div className="parent-homework-modal" style={{ maxWidth: "450px" }}>
        <header>
          <h2>{mode === "select" ? "Öğrenci Ekle" : mode === "manual" ? "Manuel Ekle" : "Listeden Aktar"}</h2>
          <button onClick={handleClose}>
            <X size={20} />
          </button>
        </header>

        <div className="parent-homework-modal-body">
          {mode === "select" && (
            <div style={{ display: "grid", gap: "16px" }}>
              <button
                className="teacher-action-card"
                style={{ width: "100%", padding: "24px", textAlign: "center" }}
                onClick={() => setMode("manual")}
              >
                <div className="teacher-action-icon blue-icon">
                  <UserPlus size={24} />
                </div>
                <strong>Manuel Öğrenci Ekle</strong>
                <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)" }}>
                  İsim girerek tek tek ekleme yapın.
                </p>
              </button>

              {/*
              <button
                className="teacher-action-card"
                style={{ width: "100%", padding: "24px", textAlign: "center" }}
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="teacher-action-icon purple-icon">
                  <Camera size={24} />
                </div>
                <strong>Fotoğraftan Aktar (OCR)</strong>
                <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)" }}>
                  Sınıf listesinin fotoğrafını yükleyin, otomatik aktaralım.
                </p>
              </button>
              <input
                type="file"
                ref={fileInputRef}
                style={{ display: "none" }}
                accept="image/*"
                onChange={handleOcrUpload}
              />
              */}
            </div>
          )}

          {mode === "manual" && (
            <form action={addStudentAction} onSubmit={() => {
              toast.success("Öğrenci başarıyla eklendi!");
              setTimeout(handleClose, 500);
            }}>
              <input type="hidden" name="classCode" value={classCode} />
              <div className="form-group">
                <label className="form-label">Öğrenci Adı Soyadı</label>
                <input
                  name="studentName"
                  required
                  placeholder="Örnek: Ahmet Yılmaz"
                  className="form-input"
                  autoFocus
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginTop: "20px" }}>
                <button type="button" onClick={handleBack} className="secondary-button" style={{ margin: 0 }}>
                  Geri
                </button>
                <button type="submit" className="primary-button teacher-button" style={{ margin: 0 }}>
                  Kaydet
                </button>
              </div>
            </form>
          )}

          {mode === "ocr" && (
            <div style={{ textAlign: "center", padding: "20px 0" }}>
              {isProcessing ? (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "16px" }}>
                  <Loader2 className="animate-spin" size={48} color="var(--teacher-purple)" />
                  <p style={{ fontWeight: 600 }}>Liste taranıyor...</p>
                  <p style={{ fontSize: "14px", color: "var(--text-muted)" }}>
                    Görüntüdeki isimler yapay zeka ile çıkartılıyor.
                  </p>
                </div>
              ) : (
                <>
                  <div style={{ textAlign: "left", marginBottom: "20px" }}>
                    <p style={{ fontWeight: 700, marginBottom: "12px" }}>Bulunan Öğrenciler ({ocrResult.length})</p>
                    <div style={{ 
                      maxHeight: "240px", 
                      overflowY: "auto", 
                      border: "1px solid var(--border-soft)", 
                      borderRadius: "12px",
                      background: "#f8fafc"
                    }}>
                      {ocrResult.map((name, idx) => (
                        <div key={idx} style={{ 
                          padding: "10px 14px", 
                          borderBottom: idx === ocrResult.length - 1 ? "none" : "1px solid var(--border-soft)",
                          display: "flex",
                          alignItems: "center",
                          gap: "10px"
                        }}>
                          <div style={{ width: "24px", height: "24px", borderRadius: "50%", background: "var(--teacher-blue)", color: "white", display: "grid", placeItems: "center", fontSize: "12px", fontWeight: "bold" }}>
                            {idx + 1}
                          </div>
                          <span style={{ fontWeight: 500 }}>{name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <button type="button" onClick={handleBack} className="secondary-button" style={{ margin: 0 }}>
                      İptal
                    </button>
                    <button 
                      type="button" 
                      className="primary-button teacher-button" 
                      style={{ margin: 0 }}
                      disabled={isSaving}
                      onClick={handleBulkAdd}
                    >
                      {isSaving ? (
                        <>
                          <Loader2 className="animate-spin" size={20} style={{ marginRight: '8px' }} />
                          Ekleniyor...
                        </>
                      ) : (
                        "Hepsini Ekle"
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
