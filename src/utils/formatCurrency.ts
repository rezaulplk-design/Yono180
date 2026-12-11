export function roundRupees(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 1000) / 1000;
}

export function formatRupees(amount: number): string {
  const safe = roundRupees(amount);
  if (Number.isInteger(safe)) {
    return `₹${safe.toLocaleString()}`;
  }
  const abs = Math.abs(safe);
  const decimals = abs < 0.01 ? 3 : 2;
  return `₹${safe.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: 3,
  })}`;
}
