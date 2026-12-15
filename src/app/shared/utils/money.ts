// The backend keeps money as millimes (1 TND = 1000 millimes) so there are no rounding errors.

export function toMillimes(tnd: number | null | undefined): number | null {
  if (tnd === null || tnd === undefined || Number.isNaN(tnd)) {
    return null;
  }
  return Math.round(tnd * 1000);
}

export function formatTnd(millimes: number): string {
  return (millimes / 1000).toFixed(3) + ' TND';
}
