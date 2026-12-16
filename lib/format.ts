export function toDisplayName(value: string | null | undefined) {
  const text = String(value ?? "").trim().replace(/\s+/g, " ");

  if (!text) {
    return "";
  }

  return text
    .split(" ")
    .map((word) =>
      word
        .split("-")
        .map((part) => {
          const lower = part.toLocaleLowerCase("tr-TR");
          return lower ? `${lower[0].toLocaleUpperCase("tr-TR")}${lower.slice(1)}` : lower;
        })
        .join("-")
    )
    .join(" ");
}

