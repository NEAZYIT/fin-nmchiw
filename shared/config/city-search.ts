export function normalizeCityName(value: string) {
  return value.normalize("NFKD").toLowerCase()
    .replace(/\p{Mark}/gu, "")
    .replace(/ـ/g, "")
    .replace(/ى/g, "ي")
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .trim();
}
