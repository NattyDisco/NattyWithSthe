import { useState, useMemo, useCallback } from "react";
import { useEmployees } from "@/context/EmployeeContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, X } from "lucide-react";

export interface SearchableEmployee {
  id: string;
  name: string;
  employee_id?: string | null;
  email?: string | null;
  department: string;
  position?: string;
  phone?: string;
  [key: string]: unknown;
}

interface EmployeeSearchSelectProps {
  value?: string;
  onValueChange: (employeeId: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
  triggerClassName?: string;
  disabled?: boolean;
  allowClear?: boolean;
  maxResults?: number;
  searchPlaceholder?: string;
  employees?: SearchableEmployee[];
}

export function EmployeeSearchSelect({
  value,
  onValueChange,
  placeholder = "Select employee",
  label,
  className,
  triggerClassName,
  disabled = false,
  allowClear = true,
  maxResults = 50,
  searchPlaceholder = "Search by name, ID, email, dept...",
  employees: externalEmployees,
}: EmployeeSearchSelectProps) {
    const context = useEmployees();
  const employees = externalEmployees ?? context.employees;
  const [search, setSearch] = useState("");

  const filteredEmployees = useMemo(() => {
    if (!search.trim()) {
      return employees.slice(0, maxResults);
    }
    const term = search.toLowerCase().trim();
    return employees
      .filter((e) => {
        const empId = e.employee_id || "";
        const email = e.email || "";
        const dept = e.department || "";
        const position = e.position || "";
        const phone = e.phone || "";
        return (
          e.name.toLowerCase().includes(term) ||
          empId.toLowerCase().includes(term) ||
          email.toLowerCase().includes(term) ||
          dept.toLowerCase().includes(term) ||
          position.toLowerCase().includes(term) ||
          phone.toLowerCase().includes(term)
        );
      })
      .slice(0, maxResults);
  }, [employees, search, maxResults]);

  const selectedEmployee = useMemo(
    () => employees.find((e) => e.id === value),
    [employees, value],
  );

  const handleClear = useCallback(() => {
    onValueChange("");
    setSearch("");
  }, [onValueChange]);

  const handleValueChange = useCallback(
    (val: string) => {
      onValueChange(val);
      setSearch("");
    },
    [onValueChange],
  );

  return (
    <div className={className}>
      {label && (
        <label className="text-sm font-medium mb-2 block">{label}</label>
      )}
      <div className="relative">
        <Input
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pr-10 bg-background/80"
          disabled={disabled}
          aria-label="Search employees"
        />
        <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
      </div>
      <div className="mt-2 flex items-center gap-2">
        <Select
          value={value || undefined}
          onValueChange={handleValueChange}
          disabled={disabled}
        >
          <SelectTrigger className={triggerClassName} aria-label="Select employee">
            <SelectValue placeholder={placeholder}>
              {selectedEmployee && (
                <div className="flex flex-col">
                  <span>{selectedEmployee.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {selectedEmployee.employee_id
                      ? `${selectedEmployee.employee_id} • ${selectedEmployee.department}`
                      : selectedEmployee.department}
                  </span>
                </div>
              )}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {filteredEmployees.length === 0 ? (
              <div className="p-2 text-sm text-muted-foreground">
                No employees found
              </div>
            ) : (
              filteredEmployees.map((emp) => (
                <SelectItem key={emp.id} value={emp.id}>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-medium">{emp.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {emp.employee_id
                        ? `${emp.employee_id} • ${emp.department}`
                        : emp.department}
                    </span>
                  </div>
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
        {allowClear && value && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={handleClear}
            aria-label="Clear selection"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}
