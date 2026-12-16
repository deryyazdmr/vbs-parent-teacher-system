import { db } from "@/lib/db";

export type TeacherMessageMode = "window" | "always" | "closed";

export type TeacherMessageSettings = {
  mode: TeacherMessageMode;
  start: string;
  end: string;
};

const defaultSettings: TeacherMessageSettings = {
  mode: "window",
  start: "08:00",
  end: "21:00",
};

type TeacherMessageSettingsRow = {
  messageMode: string | null;
  messageStart: string | null;
  messageEnd: string | null;
};

function normalizeMode(mode: string | null | undefined): TeacherMessageMode {
  return mode === "always" || mode === "closed" || mode === "window"
    ? mode
    : defaultSettings.mode;
}

function normalizeTime(value: string | null | undefined, fallback: string) {
  return value && /^\d{2}:\d{2}$/.test(value) ? value : fallback;
}

function toMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function normalizeTeacherMessageSettings(
  settings: Partial<TeacherMessageSettings> | null | undefined
): TeacherMessageSettings {
  return {
    mode: normalizeMode(settings?.mode),
    start: normalizeTime(settings?.start, defaultSettings.start),
    end: normalizeTime(settings?.end, defaultSettings.end),
  };
}

export async function getTeacherMessageSettings(
  teacherUserId: string
): Promise<TeacherMessageSettings> {
  const result = await db.query<TeacherMessageSettingsRow>(
    `SELECT "messageMode", "messageStart", "messageEnd"
     FROM "Teacher"
     WHERE "userId" = $1
     LIMIT 1`,
    [teacherUserId]
  );

  const row = result.rows[0];

  return normalizeTeacherMessageSettings({
    mode: row?.messageMode as TeacherMessageMode | undefined,
    start: row?.messageStart ?? undefined,
    end: row?.messageEnd ?? undefined,
  });
}

export function isMessagingAllowedBySettings(
  settings: TeacherMessageSettings,
  date = new Date()
) {
  if (settings.mode === "always") return true;
  if (settings.mode === "closed") return false;

  const currentMinutes = date.getHours() * 60 + date.getMinutes();
  const startMinutes = toMinutes(settings.start);
  const endMinutes = toMinutes(settings.end);

  if (startMinutes === endMinutes) return true;

  if (startMinutes < endMinutes) {
    return currentMinutes >= startMinutes && currentMinutes < endMinutes;
  }

  return currentMinutes >= startMinutes || currentMinutes < endMinutes;
}

export function getMessageAvailabilityText(settings: TeacherMessageSettings) {
  if (settings.mode === "always") {
    return "Veliler öğretmene günün her saati mesaj gönderebilir.";
  }

  if (settings.mode === "closed") {
    return "Öğretmen mesajlaşmayı geçici olarak kapattı.";
  }

  return `Veliler öğretmene ${settings.start} - ${settings.end} arasında mesaj gönderebilir.`;
}
