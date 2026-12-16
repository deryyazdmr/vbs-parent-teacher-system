const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function normalizeDateString(dateStr: string) {
  if (!DATE_ONLY_PATTERN.test(dateStr)) {
    throw new Error(`Geçersiz tarih formatı: ${dateStr}`);
  }

  return dateStr;
}

export function dateStringToPrismaDate(dateStr: string) {
  const normalized = normalizeDateString(dateStr);
  const [year, month, day] = normalized.split("-").map(Number);

  return new Date(Date.UTC(year, month - 1, day));
}

export function dateToDateString(date: Date | string) {
  if (typeof date === "string") {
    return normalizeDateString(date.slice(0, 10));
  }

  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function getTodayDateString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function formatDateStringTR(
  dateStr: string,
  options: Intl.DateTimeFormatOptions
) {
  const normalized = normalizeDateString(dateStr);
  const [year, month, day] = normalized.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("tr-TR", options);
}
