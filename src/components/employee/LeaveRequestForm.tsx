import { useState, useEffect, useRef } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import {
  Clock,
  AlertTriangle,
  Upload,
  X,
  FileText,
  Info,
  CalendarCheck,
} from "lucide-react";
import { calculateWorkingDays, LEAVE_TYPES } from "@/lib/employeeApi";
import type { LeaveTypeRow, LeavePolicyRow, LeaveSettingsRow, LeaveBalanceRow } from "@/lib/employeeApi";

export interface LeaveRequestFormData {
  type: string;
  start_date: string;
  end_date: string;
  reason: string;
  documents: File[];
}

interface LeaveRequestFormProps {
  mode: "employee" | "admin";
  companyId: string;
  employeeId?: string;
  employeeName?: string;
  leaveTypes: LeaveTypeRow[];
  policies: LeavePolicyRow[];
  leaveSettings: LeaveSettingsRow | null;
  balances?: LeaveBalanceRow[];
  onSubmit: (data: LeaveRequestFormData) => Promise<void>;
  submitLabel?: string;
  initialData?: Partial<LeaveRequestFormData>;
}

const fallbackLeaveTypes = LEAVE_TYPES.map(t => ({ id: t.value, code: t.value, name: t.label, company_id: "", color: "#6366f1", icon: "CalendarDays", is_active: true as boolean, is_paid: true as boolean, is_statutory: false as boolean, requires_approval: true as boolean, requires_document: false as boolean, approval_levels: 1, max_consecutive_days: null, min_notice_days: 1, carry_forward_enabled: false, carry_forward_max_days: 0, carry_forward_expiry_months: 12, display_order: 0, description: null, metadata: null, created_at: "", updated_at: "" }));

export const LeaveRequestForm = ({
  mode,
  companyId,
  employeeId,
  employeeName,
  leaveTypes,
  policies,
  leaveSettings,
  balances,
  onSubmit,
  submitLabel = "Submit Request",
  initialData,
}: LeaveRequestFormProps) => {
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<LeaveRequestFormData>({
    type: initialData?.type || "",
    start_date: initialData?.start_date || "",
    end_date: initialData?.end_date || "",
    reason: initialData?.reason || "",
    documents: initialData?.documents || [],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadedFiles, setUploadedFiles] = useState<{ name: string; size: number; url?: string }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const effectiveLeaveTypes = (() => {
    if (leaveTypes.length === 0) return fallbackLeaveTypes;
    const valid = leaveTypes.filter(t => t.code && t.name);
    return valid.length > 0 ? valid : fallbackLeaveTypes;
  })();

  const selectedType = effectiveLeaveTypes.find((t) => t.code === form.type);
  const selectedPolicy = selectedType
    ? policies.find((p) => p.leave_type_id === selectedType.id) || policies[0]
    : policies[0];

  const selectedBalance = selectedType
    ? balances?.find((b) => b.leave_type_id === selectedType.id)
    : undefined;

  const totalDays =
    form.start_date && form.end_date && form.end_date >= form.start_date
      ? Math.max(1, Math.round((new Date(form.end_date).getTime() - new Date(form.start_date).getTime()) / 86400000) + 1)
      : 0;

  const workingDays =
    totalDays > 0 && leaveSettings
      ? calculateWorkingDays(form.start_date, form.end_date, leaveSettings.weekend_days)
      : totalDays;

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!form.type) newErrors.type = "Please select a leave type";
    if (!form.start_date) newErrors.start_date = "Start date is required";
    if (!form.end_date) newErrors.end_date = "End date is required";
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      newErrors.end_date = "End date cannot be before start date";
    }

    if (selectedPolicy) {
      if (selectedPolicy.max_consecutive_days && totalDays > selectedPolicy.max_consecutive_days) {
        newErrors.end_date = `Maximum ${selectedPolicy.max_consecutive_days} consecutive days allowed`;
      }
      if (form.start_date) {
        const startDate = new Date(form.start_date + "T00:00:00");
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const diffDays = Math.ceil((startDate.getTime() - today.getTime()) / 86400000);
        if (selectedPolicy.min_notice_days && diffDays < selectedPolicy.min_notice_days) {
          newErrors.start_date = `Minimum ${selectedPolicy.min_notice_days} days notice required`;
        }
      }
    }

    if (selectedType?.requires_document && form.documents.length === 0) {
      newErrors.documents = "Supporting document is required for this leave type";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      toast.error("Please fix the validation errors");
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(form);
      setForm({ type: "", start_date: "", end_date: "", reason: "", documents: [] });
      setUploadedFiles([]);
      setErrors({});
    } catch (e: any) {
      toast.error(e?.message || "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setForm((f) => ({ ...f, documents: [...f.documents, ...files] }));
    setUploadedFiles((prev) => [
      ...prev,
      ...files.map((f) => ({ name: f.name, size: f.size, url: URL.createObjectURL(f) })),
    ]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = (index: number) => {
    setForm((f) => ({ ...f, documents: f.documents.filter((_, i) => i !== index) }));
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-6">
      {selectedPolicy && (
        <div className="rounded-xl border border-border/60 bg-muted/30 p-4">
          <h4 className="flex items-center gap-2 font-medium text-sm mb-3">
            <Info className="h-4 w-4 text-primary" />
            Policy Rules
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <p className="text-muted-foreground">Max Days</p>
              <p className="font-medium">{selectedPolicy.max_consecutive_days || "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Notice Period</p>
              <p className="font-medium">{selectedPolicy.min_notice_days} days</p>
            </div>
            <div>
              <p className="text-muted-foreground">Paid %</p>
              <p className="font-medium">{selectedPolicy.paid_percentage}%</p>
            </div>
            <div>
              <p className="text-muted-foreground">Certificate</p>
              <p className="font-medium">
                {selectedPolicy.requires_medical_certificate ? `After ${selectedPolicy.certificate_after_days} days` : "Not required"}
              </p>
            </div>
          </div>
        </div>
      )}

      {selectedBalance && (
        <div className="rounded-xl border border-border/60 bg-muted/30 p-4">
          <h4 className="flex items-center gap-2 font-medium text-sm mb-2">
            <CalendarCheck className="h-4 w-4 text-primary" />
            Leave Balance
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <p className="text-muted-foreground">Entitlement</p>
              <p className="font-medium">{selectedBalance.entitlement_days} days</p>
            </div>
            <div>
              <p className="text-muted-foreground">Used</p>
              <p className="font-medium">{selectedBalance.used_days} days</p>
            </div>
            <div>
              <p className="text-muted-foreground">Pending</p>
              <p className="font-medium">{selectedBalance.pending_days} days</p>
            </div>
            <div>
              <p className="text-muted-foreground">Remaining</p>
              <p className="font-medium">{selectedBalance.current_balance} days</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>Leave Type</Label>
          <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))} modal={false}>
            <SelectTrigger className={errors.type ? "border-destructive" : ""}>
              <SelectValue placeholder="Select leave type" />
            </SelectTrigger>
            <SelectContent>
              {effectiveLeaveTypes.map((t) => (
                <SelectItem key={t.id} value={t.code}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.type && <p className="text-xs text-destructive">{errors.type}</p>}
        </div>

        <div className="space-y-1">
          <Label>Start Date</Label>
          <Input
            type="date"
            value={form.start_date}
            onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
            className={errors.start_date ? "border-destructive" : ""}
          />
          {errors.start_date && <p className="text-xs text-destructive">{errors.start_date}</p>}
        </div>

        <div className="space-y-1">
          <Label>End Date</Label>
          <Input
            type="date"
            value={form.end_date}
            onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
            className={errors.end_date ? "border-destructive" : ""}
          />
          {errors.end_date && <p className="text-xs text-destructive">{errors.end_date}</p>}
        </div>
      </div>

      {workingDays > 0 && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex items-center gap-3">
          <CalendarCheck className="h-5 w-5 text-primary" />
          <div>
            <p className="text-sm font-medium">
              {workingDays} working day{workingDays !== 1 ? "s" : ""}
            </p>
            <p className="text-xs text-muted-foreground">
              {totalDays} total calendar day{totalDays !== 1 ? "s" : ""} (excluding weekends)
            </p>
          </div>
        </div>
      )}

      <div className="space-y-1">
        <Label>Reason (optional)</Label>
        <Textarea
          value={form.reason}
          onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
          placeholder="Add a note for your manager..."
        />
      </div>

      <div className="space-y-1">
        <Label>
          Supporting Documents {selectedType?.requires_document && <span className="text-destructive">*</span>}
        </Label>
        <div
          className="border-2 border-dashed border-border/60 rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">Click to upload or drag and drop</p>
          <p className="text-xs text-muted-foreground/70">PDF, JPG, PNG up to 10MB</p>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={handleFileChange}
            accept=".pdf,.jpg,.jpeg,.png"
          />
        </div>
        {errors.documents && <p className="text-xs text-destructive">{errors.documents}</p>}

        {uploadedFiles.length > 0 && (
          <div className="space-y-2 mt-2">
            {uploadedFiles.map((file, i) => (
              <div
                key={i}
                className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 text-primary shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{file.name}</p>
                    <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeFile(i)}
                  className="shrink-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Button onClick={handleSubmit} disabled={submitting} className="w-full">
        {submitting ? "Submitting..." : submitLabel}
      </Button>

      {mode === "employee" && (
        <p className="text-[11px] text-muted-foreground text-center">
          You cannot approve or modify leave. An administrator will review your request.
        </p>
      )}
    </div>
  );
};
