/**
 * Deterministic money helpers in integer centimes (1 MAD = 100 centimes).
 */
export function centimesToMad(centimes: number): number {
  return Math.round(centimes / 100);
}

export function madToCentimes(mad: number): number {
  return Math.max(0, Math.round(mad * 100));
}

export function calculateGroupBudgetCentimes(
  perPersonCentimes: number,
  people: number
): number {
  return Math.max(0, Math.round(perPersonCentimes) * Math.max(1, Math.round(people)));
}
