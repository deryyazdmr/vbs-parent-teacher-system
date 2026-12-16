"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, ArrowRight } from "lucide-react";

type Classroom = {
  name: string;
  code: string;
};

type ClassSwitcherProps = {
  classrooms: Classroom[];
  currentClassCode: string;
};

export default function ClassSwitcher({ classrooms, currentClassCode }: ClassSwitcherProps) {
  const [selectedCode, setSelectedCode] = useState(currentClassCode);
  const router = useRouter();

  const handleGo = () => {
    if (selectedCode === currentClassCode) return;
    router.push(`/teacher/classes/${encodeURIComponent(selectedCode)}`);
  };

  const handleExit = () => {
    router.push("/teacher/dashboard");
  };

  return (
    <div className="class-switcher-container">
      <div className="class-switcher-main">
        <select
          className="teacher-class-select"
          aria-label="Sınıf seç"
          value={selectedCode}
          onChange={(e) => setSelectedCode(e.target.value)}
        >
          {classrooms.map((cls) => (
            <option key={cls.code} value={cls.code}>
              {cls.name.toLocaleUpperCase("tr-TR")}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleGo}
          className="class-switcher-go"
          disabled={selectedCode === currentClassCode}
        >
          <ArrowRight size={18} />
          <span>Git</span>
        </button>
      </div>

      <button
        type="button"
        onClick={handleExit}
        className="class-switcher-exit"
        title="Sınıf seçimine dön"
      >
        <LogOut size={18} />
        <span>Sınıftan Çık</span>
      </button>
    </div>
  );
}
