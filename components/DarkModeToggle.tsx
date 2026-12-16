"use client";

import { useEffect, useState } from "react";
import { getStoredDarkMode, setStoredDarkMode } from "./ThemeController";

export default function DarkModeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setIsDark(getStoredDarkMode());
    }, 0);

    return () => window.clearTimeout(timeout);
  }, []);

  const toggleDarkMode = () => {
    setIsDark((current) => {
      const next = !current;
      setStoredDarkMode(next);
      return next;
    });
  };

  return (
    <button
      type="button"
      className={`settings-toggle-button ${isDark ? "active" : ""}`}
      role="switch"
      aria-checked={isDark}
      aria-label="Koyu modu değiştir"
      onClick={toggleDarkMode}
    >
      <span />
    </button>
  );
}
