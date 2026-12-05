/** ₹1,500 — Indian digit grouping, no decimals. */
export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

/** "300ml" / "3 × 10ml" for the oil kit. */
export function formatSize(sizeMl: number | null, kind: string): string {
  if (kind === "accessory") return "3 × 10ml";
  return sizeMl ? `${sizeMl}ml` : "—";
}

export function formatDateTimeIst(value: Date | string): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(d);
}

/** ATM-7F3K2Q — short, readable over WhatsApp, no ambiguous characters. */
export function makeOrderReference(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `ATM-${out}`;
}
