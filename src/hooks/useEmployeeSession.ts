import { useCallback, useEffect, useState } from "react";

export interface EmployeeSession {
  id: string;
  name: string;
  department: string;
  position: string;
  employee_id?: string | null;
  company_id?: string | null;
  role: string;
}

const KEY = "employee_session";

export function readEmployeeSession(): EmployeeSession | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as EmployeeSession) : null;
  } catch {
    return null;
  }
}

export function clearEmployeeSession() {
  sessionStorage.removeItem(KEY);
}

export function useEmployeeSession() {
  const [session, setSession] = useState<EmployeeSession | null>(() => readEmployeeSession());

  useEffect(() => {
    const onStorage = () => setSession(readEmployeeSession());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const refresh = useCallback(() => setSession(readEmployeeSession()), []);

  return { session, setSession, refresh };
}
