// Local persistence for POS-related settings (expiry threshold, points rate)
const KEY = "pos_settings_v1";

export interface PosSettings {
  expiryWarningDays: number; // days before expiry to show warning
  pointsPerCurrency: number; // points earned per 1 unit of currency
}

const DEFAULTS: PosSettings = {
  expiryWarningDays: 30,
  pointsPerCurrency: 1,
};

export const getPosSettings = (): PosSettings => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return DEFAULTS;
  }
};

export const savePosSettings = (s: PosSettings) => {
  localStorage.setItem(KEY, JSON.stringify(s));
};

export type ExpiryStatus = "expired" | "warning" | "ok" | "none";

export const getExpiryStatus = (expiryDate: string | null | undefined, warningDays: number): ExpiryStatus => {
  if (!expiryDate) return "none";
  const exp = new Date(expiryDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.floor((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return "expired";
  if (diffDays <= warningDays) return "warning";
  return "ok";
};

export const daysUntilExpiry = (expiryDate: string): number => {
  const exp = new Date(expiryDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.floor((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};
