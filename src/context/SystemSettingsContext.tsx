import { createContext, useContext, useEffect, useState, ReactNode } from "react";

const STORAGE_KEY = "system_settings_v1";

export interface SystemSettings {
  // Localization
  language: string;
  currencyCode: string;
  currencySymbol: string;
  // Company
  companyName: string;
  companyEmail: string;
  companyPhone: string;
  companyAddress: string;
  // POS / Tax
  taxRate: number;
  receiptFooter: string;
  receiptLogoUrl: string;
  // Notifications
  emailNotif: boolean;
  docExpiryNotif: boolean;
  leaveNotif: boolean;
  payrollNotif: boolean;
  // Appearance
  theme: "light" | "dark" | "system";
  density: "comfortable" | "compact";
  // Working hours
  workWeekStart: number; // 0=Sun
  workDayStart: string; // "08:00"
  workDayEnd: string; // "17:00"
  // Backup
  autoBackup: boolean;
}

const DEFAULTS: SystemSettings = {
  language: "en",
  currencyCode: "LSL",
  currencySymbol: "M",
  companyName: "My Company",
  companyEmail: "info@company.com",
  companyPhone: "+266 0000 0000",
  companyAddress: "",
  taxRate: 15,
  receiptFooter: "Thank you for your purchase!",
  receiptLogoUrl: "",
  emailNotif: true,
  docExpiryNotif: true,
  leaveNotif: true,
  payrollNotif: true,
  theme: "light",
  density: "comfortable",
  workWeekStart: 1,
  workDayStart: "08:00",
  workDayEnd: "17:00",
  autoBackup: false,
};

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$", EUR: "€", GBP: "£", AED: "د.إ", SAR: "﷼", INR: "₹",
  LSL: "M", ZAR: "R", NGN: "₦", KES: "KSh", GHS: "GH₵", ETB: "Br",
  TZS: "TSh", UGX: "USh", RWF: "FRw", MWK: "MK", ZMW: "ZK", BWP: "P",
  NAD: "N$", MZN: "MT", MAD: "MAD", EGP: "E£", XOF: "CFA", XAF: "FCFA",
  AOA: "Kz", CDF: "FC", SZL: "E", MUR: "₨", SCR: "₨", GMD: "D",
  SLL: "Le", LRD: "L$", DJF: "Fdj", SDG: "SDG", SOS: "Sh", TND: "DT",
  DZD: "DA", LYD: "LD",
};

interface Ctx {
  settings: SystemSettings;
  update: (patch: Partial<SystemSettings>) => void;
  reset: () => void;
  formatCurrency: (n: number, opts?: { decimals?: number }) => string;
  symbolFor: (code: string) => string;
}

const SystemSettingsContext = createContext<Ctx | null>(null);

export const SystemSettingsProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<SystemSettings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
    } catch (error) {
      console.warn("Failed to load saved system settings from local storage.", error);
    }
    return DEFAULTS;
  });

  // Persist
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  // Apply theme
  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode: "light" | "dark") => {
      root.classList.toggle("dark", mode === "dark");
    };
    if (settings.theme === "system") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      apply(mq.matches ? "dark" : "light");
      const handler = (e: MediaQueryListEvent) => apply(e.matches ? "dark" : "light");
      mq.addEventListener("change", handler);
      return () => mq.removeEventListener("change", handler);
    }
    apply(settings.theme);
  }, [settings.theme]);

  const update = (patch: Partial<SystemSettings>) => {
    setSettings(prev => {
      const next = { ...prev, ...patch };
      if (patch.currencyCode && !patch.currencySymbol) {
        next.currencySymbol = CURRENCY_SYMBOLS[patch.currencyCode] || patch.currencyCode;
      }
      return next;
    });
  };

  const reset = () => setSettings(DEFAULTS);

  const formatCurrency = (n: number, opts?: { decimals?: number }) => {
    const d = opts?.decimals ?? 2;
    const safe = isFinite(n) ? n : 0;
    return `${settings.currencySymbol} ${safe.toLocaleString(undefined, {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    })}`;
  };

  const symbolFor = (code: string) => CURRENCY_SYMBOLS[code] || code;

  return (
    <SystemSettingsContext.Provider value={{ settings, update, reset, formatCurrency, symbolFor }}>
      {children}
    </SystemSettingsContext.Provider>
  );
};

export const useSystemSettings = () => {
  const ctx = useContext(SystemSettingsContext);
  if (!ctx) throw new Error("useSystemSettings must be used within SystemSettingsProvider");
  return ctx;
};

export { CURRENCY_SYMBOLS };
