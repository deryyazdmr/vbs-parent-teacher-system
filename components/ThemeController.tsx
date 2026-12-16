"use client";

import { useEffect } from "react";

const THEME_STORAGE_KEY = "okul-theme";

export function applyTheme(isDark: boolean) {
  document.documentElement.classList.toggle("dark-mode", isDark);
  document.body.classList.toggle("dark-mode", isDark);
}

export function getStoredDarkMode() {
  return localStorage.getItem(THEME_STORAGE_KEY) === "dark";
}

export function setStoredDarkMode(isDark: boolean) {
  localStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "light");
  applyTheme(isDark);
}

export default function ThemeController() {
  useEffect(() => {
    applyTheme(getStoredDarkMode());
  }, []);

  return null;
}
