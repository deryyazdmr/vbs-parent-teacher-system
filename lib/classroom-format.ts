const JOIN_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function normalizeWhitespace(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

function toTurkishUpper(value: string) {
  return normalizeWhitespace(value).toLocaleUpperCase("tr-TR");
}

function getSchoolLevel(grade: number) {
  if (grade <= 4) return "İLKOKUL";
  if (grade <= 8) return "ORTAOKUL";
  return "LİSE";
}

export function formatClassroomName(input: string) {
  const upperInput = toTurkishUpper(input);
  const parsableInput = upperInput
    .replace(/\b(?:İLKOKUL|ORTAOKUL|LİSE|SINIF)\b/g, " ")
    .replace(/\s+/g, " ");

  const match = parsableInput.match(/(?:^|[^0-9])(1[0-2]|[1-9])(?:\s*[.\-/]\s*|\s+)?([A-Z])?/);
  if (!match) {
    return upperInput;
  }

  const grade = Number(match[1]);
  const section = match[2] ?? "";

  if (section) {
    return `${grade}-${section}`;
  }
  return `${grade}`;
}

export function formatCompactClassroomName(input: string) {
  const formattedName = formatClassroomName(input);
  const match = formattedName.match(/^(?:İLKOKUL|ORTAOKUL|LİSE)\s+(.+)$/);

  return match?.[1] ?? formattedName;
}

export function normalizeJoinCode(input: string) {
  return input
    .trim()
    .toLocaleUpperCase("tr-TR")
    .replace(/\s+/g, "")
    .replace(/_+/g, "-")
    .replace(/-+/g, "-");
}

export function getJoinCodeLookupCandidates(input: string) {
  const normalized = normalizeJoinCode(input);
  const asciiTurkishVariant = normalized.replace(/İ/g, "I");
  const classCodePrefixMatch = normalized.match(/^((?:1[0-2]|[1-9])[A-Z]?)-(.+)$/);
  const compactLegacyMatch = normalized.match(/^((?:1[0-2]|[1-9])[A-Z]?-.+)$/);
  const legacyLevelCandidates = compactLegacyMatch
    ? ["İLKOKUL", "ORTAOKUL", "LİSE"].map((level) => `${level}-${compactLegacyMatch[1]}`)
    : [];
  const genericPrefixCandidates = classCodePrefixMatch
    ? [`SINIF-${classCodePrefixMatch[2]}`, `OKUL-${classCodePrefixMatch[2]}`]
    : [];

  return Array.from(
    new Set(
      [
        normalized,
        asciiTurkishVariant,
        normalized.replace(/^SINIF-/, "OKUL-"),
        normalized.replace(/^OKUL-/, "SINIF-"),
        ...genericPrefixCandidates,
        ...legacyLevelCandidates,
        ...legacyLevelCandidates.map((code) => code.replace(/İ/g, "I")),
      ]
        .filter(Boolean)
    )
  );
}

export function formatDisplayJoinCode(input: string) {
  const normalized = normalizeJoinCode(input);
  const legacyMatch = normalized.match(/^(?:İLKOKUL|ILKOKUL|ORTAOKUL|LİSE|LISE)-((?:1[0-2]|[1-9])[A-Z]?-.+)$/);

  return legacyMatch?.[1] ?? normalized.replace(/^OKUL-/, "SINIF-");
}

export function createJoinCode(randomBytes: (size: number) => Uint8Array, className?: string) {
  const bytes = randomBytes(6);
  const randomPart = Array.from(bytes, (byte) => JOIN_CODE_ALPHABET[byte % JOIN_CODE_ALPHABET.length]).join("");
  const classPrefix = className ? formatCompactClassroomName(className).replace(/[^0-9A-Z]/g, "") : "SINIF";

  return `${classPrefix || "SINIF"}-${randomPart}`;
}
