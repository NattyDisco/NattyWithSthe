import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Calendar, Clock, Shield, Settings2, Bell, FileText, Scale, Users, Gavel, RotateCcw, Mail } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useCompany } from "@/context/CompanyContext";
import { PageBackground } from "@/components/PageBackground";
import { notifyLeaveEvent } from "@/lib/notifications/leaveNotifications";

type LeaveSettingsRow = Database["public"]["Tables"]["leave_settings"]["Row"];

const defaultSettings: Omit<LeaveSettingsRow, "id" | "company_id" | "created_at" | "updated_at"> = {
  weekend_days: [5, 6],
  working_days_per_week: 5,
  leave_year_start_day: 1,
  leave_year_start_month: 1,
  probation_period_months: 3,
  carry_forward_enabled: true,
  carry_forward_max_months: 12,
  require_manager_approval: true,
  require_hr_approval: false,
  auto_approve_threshold_days: 0,
  send_email_notifications: true,
  balance_check_required: true,
  negative_balance_allowed: false,
  allow_employee_cancel: true,
  cancel_before_start_days: 1,
  timezone: "Africa/Maseru",
  country: "LS",
  is_active: true,
  metadata: null,
  email_from_address: null,
  email_from_name: null,
  max_hours_per_day: 8,
  max_hours_per_week: 45,
  overtime_weekday_multiplier: 1.5,
  overtime_sunday_multiplier: 2.0,
  overtime_holiday_multiplier: 2.5,
  annual_leave_entitlement_days: 21,
  annual_leave_min_service_months: 6,
  sick_leave_paid_days: 9,
  sick_leave_unpaid_days: 14,
  sick_leave_certificate_after_days: 2,
  maternity_leave_days: 90,
  maternity_leave_paid_percentage: 100,
  paternity_leave_days: 5,
  family_responsibility_leave_days: 4,
  max_consecutive_leave_days: 30,
  leave_application_min_days: 7,
  carry_forward_max_days: 5,
  notice_period_probation_weeks: 1,
  notice_period_after_probation_weeks: 2,
  notice_period_after_1_year_weeks: 4,
  rest_period_hours: 11,
  rest_days_per_week: 1,
  public_holiday_working_compensation_multiplier: 2.5,
  accrual_method: "yearly_front_load",
  accrual_frequency: "yearly",
};

const accrualMethods = [
  { value: "yearly_front_load", label: "Yearly Front-Load" },
  { value: "yearly_back_load", label: "Yearly Back-Load" },
  { value: "monthly", label: "Monthly Accrual" },
  { value: "pro_rata", label: "Pro-Rata" },
];

const accrualFrequencies = [
  { value: "yearly", label: "Yearly" },
  { value: "monthly", label: "Monthly" },
  { value: "biweekly", label: "Bi-weekly" },
  { value: "weekly", label: "Weekly" },
];

const LeaveSettings = () => {
  const { company, companies, loading: companyLoading, switchCompany } = useCompany();
  const navigate = useNavigate();
  const [settings, setSettings] = useState<LeaveSettingsRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("general");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");
  const [forceLoaded, setForceLoaded] = useState(false);

  const companyId = company?.id || selectedCompanyId;

  const fetchSettings = async () => {
    console.log("[LeaveSettings] fetchSettings start", { companyId, selectedCompanyId });
    setLoading(true);
    setErrorMsg(null);

    if (!companyId) {
      console.warn("[LeaveSettings] No companyId available");
      setSettings(null);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("leave_settings")
        .select("*")
        .eq("company_id", companyId)
        .maybeSingle();

      console.log("[LeaveSettings] query result", { data, error: error?.message });

      if (error) {
        console.error("Failed to load leave settings:", error);
        setErrorMsg(error.message || "Failed to load leave settings from database.");
        toast.error("Failed to load leave settings");
        setSettings(null);
      } else if (data) {
        setSettings({ ...defaultSettings, ...data } as LeaveSettingsRow);
      } else {
        console.log("[LeaveSettings] No settings found, creating defaults");
        setSettings({ ...defaultSettings, id: "", company_id: companyId, created_at: "", updated_at: "" } as LeaveSettingsRow);
      }
    } catch (err) {
      console.error("[LeaveSettings] Unexpected error:", err);
      setErrorMsg(err instanceof Error ? err.message : "Unexpected error loading settings.");
      setSettings(null);
    } finally {
      setLoading(false);
      setForceLoaded(true);
    }
  };

  useEffect(() => {
    if (companyId && !forceLoaded) {
      fetchSettings();
    } else if (!companyId && !companyLoading && !forceLoaded) {
      setLoading(false);
      setErrorMsg("Company context not loaded. Please select a company or log in again.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId, companyLoading]);

  useEffect(() => {
    if (companies.length > 0 && !selectedCompanyId && !company?.id) {
      setSelectedCompanyId(companies[0].id);
    }
  }, [companies, selectedCompanyId, company?.id]);

  const updateField = (field: string, value: any) => {
    setSettings(prev => {
      if (!prev) return prev;
      return { ...prev, [field]: value };
    });
    setErrorMsg(null);
  };

  const handleSave = async () => {
    if (!settings || !companyId) {
      toast.error("Missing company information. Please select a company or log in again.");
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      const basePayload: any = {
        weekend_days: settings.weekend_days,
        working_days_per_week: settings.working_days_per_week,
        leave_year_start_day: settings.leave_year_start_day,
        leave_year_start_month: settings.leave_year_start_month,
        probation_period_months: settings.probation_period_months,
        carry_forward_enabled: settings.carry_forward_enabled,
        carry_forward_max_months: settings.carry_forward_max_months,
        require_manager_approval: settings.require_manager_approval,
        require_hr_approval: settings.require_hr_approval,
        auto_approve_threshold_days: settings.auto_approve_threshold_days,
        send_email_notifications: settings.send_email_notifications,
        balance_check_required: settings.balance_check_required,
        negative_balance_allowed: settings.negative_balance_allowed,
        allow_employee_cancel: settings.allow_employee_cancel,
        cancel_before_start_days: settings.cancel_before_start_days,
        timezone: settings.timezone,
        country: settings.country,
        email_from_address: settings.email_from_address,
        email_from_name: settings.email_from_name,
        is_active: settings.is_active,
      };

      if (settings.id) {
        const { error } = await supabase
          .from("leave_settings")
          .update(basePayload)
          .eq("id", settings.id);
        if (error) throw error;
        await notifyLeaveEvent({
          companyId: companyId,
          type: "leave_settings_updated",
          metadata: { settings_id: settings.id },
        });
        toast.success("Settings updated successfully.");
      } else {
        const { error } = await supabase.from("leave_settings").insert({ ...basePayload, company_id: companyId });
        if (error) throw error;
        await notifyLeaveEvent({
          companyId: companyId,
          type: "leave_settings_updated",
          metadata: { is_new: true },
        });
        toast.success("Settings created successfully.");
      }
      fetchSettings();
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Failed to save settings.";
      console.error("Save settings error:", error);
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const toggleWeekendDay = (day: number) => {
    if (!settings) return;
    const current = settings.weekend_days;
    const next = current.includes(day) ? current.filter(d => d !== day) : [...current, day].sort((a, b) => a - b);
    updateField("weekend_days", next);
  };

  const isPlaceholder = !settings?.id;

  return (
    <PageBackground variant="leave">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Leave Settings</h1>
            <p className="text-muted-foreground mt-1">Lesotho Labour Law compliant leave configuration.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <Button onClick={handleSave} disabled={saving || loading || !settings || !companyId} className="h-10 sm:h-11 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90">
              {saving ? <span className="flex items-center gap-2"><span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />Saving...</span> : isPlaceholder ? "Create Settings" : "Save Settings"}
            </Button>
          </div>
        </div>

        {!companyId && companies.length > 0 && (
          <Card className="border-border/60">
            <CardContent className="py-4">
              <Label className="text-sm font-medium mb-2 block">Select Company</Label>
              <Select value={selectedCompanyId} onValueChange={setSelectedCompanyId}>
                <SelectTrigger className="w-full sm:w-96">
                  <SelectValue placeholder="Select a company" />
                </SelectTrigger>
                <SelectContent>
                  {companies.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>
        )}

        {errorMsg && (
          <Card className="border-destructive/40 bg-destructive/5">
            <CardContent className="py-3 text-sm text-destructive flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>{errorMsg}</span>
              <Button variant="outline" size="sm" onClick={fetchSettings} className="gap-1.5">
                <RotateCcw className="h-4 w-4" /> Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">Loading settings...</CardContent>
          </Card>
        ) : !settings ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <Settings2 className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p className="mb-4">Unable to load leave settings.</p>
              <Button onClick={fetchSettings} className="gap-2">
                <RotateCcw className="h-4 w-4" /> Retry
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 lg:grid-cols-6">
              <TabsTrigger value="general">General</TabsTrigger>
              <TabsTrigger value="working">Working Hours</TabsTrigger>
              <TabsTrigger value="leave">Leave Types</TabsTrigger>
              <TabsTrigger value="approval">Approval</TabsTrigger>
              <TabsTrigger value="notifications">Notifications</TabsTrigger>
              <TabsTrigger value="legal">Legal (LS)</TabsTrigger>
            </TabsList>

            {}
            <TabsContent value="general" className="space-y-6">
              <Card className="border-border/60">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Calendar className="h-5 w-5 text-primary" /> General Settings</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Country</Label>
                      <Input value={settings.country} onChange={e => updateField("country", e.target.value.toUpperCase())} placeholder="LS" className="bg-muted/50" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Timezone</Label>
                      <Select value={settings.timezone} onValueChange={v => updateField("timezone", v)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Africa/Maseru">Africa/Maseru (Lesotho)</SelectItem>
                          <SelectItem value="Africa/Johannesburg">Africa/Johannesburg (South Africa)</SelectItem>
                          <SelectItem value="Africa/Gaborone">Africa/Gaborone (Botswana)</SelectItem>
                          <SelectItem value="Africa/Windhoek">Africa/Windhoek (Namibia)</SelectItem>
                          <SelectItem value="Africa/Mbabane">Africa/Mbabane (Eswatini)</SelectItem>
                          <SelectItem value="UTC">UTC</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Leave Year Start Month</Label>
                      <Select value={String(settings.leave_year_start_month)} onValueChange={v => updateField("leave_year_start_month", Number(v))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 12 }, (_, i) => (
                            <SelectItem key={i + 1} value={String(i + 1)}>{new Date(0, i).toLocaleString("default", { month: "long" })}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Leave Year Start Day</Label>
                      <Input type="number" min={1} max={31} value={settings.leave_year_start_day} onChange={e => updateField("leave_year_start_day", Number(e.target.value))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Working Days Per Week</Label>
                      <Input type="number" min={1} max={7} value={settings.working_days_per_week} onChange={e => updateField("working_days_per_week", Number(e.target.value))} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Weekend Days</Label>
                    <div className="flex flex-wrap gap-2">
                      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => (
                        <Button
                          key={i}
                          type="button"
                          variant={settings.weekend_days.includes(i) ? "default" : "outline"}
                          size="sm"
                          onClick={() => toggleWeekendDay(i)}
                        >
                          {d}
                        </Button>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {}
            <TabsContent value="working" className="space-y-6">
              <Card className="border-border/60">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Clock className="h-5 w-5 text-info" /> Working Hours & Overtime (Lesotho Labour Code)</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Max Hours Per Day</Label>
                      <Input type="number" min={1} max={24} value={settings.max_hours_per_day} onChange={e => updateField("max_hours_per_day", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho standard: 8 hours/day</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Max Hours Per Week (incl. overtime)</Label>
                      <Input type="number" min={1} max={168} value={settings.max_hours_per_week} onChange={e => updateField("max_hours_per_week", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho standard: 45 hours/week</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Weekday Overtime Multiplier</Label>
                      <Input type="number" min={1} max={5} step="0.1" value={settings.overtime_weekday_multiplier} onChange={e => updateField("overtime_weekday_multiplier", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho: 1.5x normal rate</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Sunday Overtime Multiplier</Label>
                      <Input type="number" min={1} max={5} step="0.1" value={settings.overtime_sunday_multiplier} onChange={e => updateField("overtime_sunday_multiplier", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho: 2.0x normal rate</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Public Holiday Multiplier</Label>
                      <Input type="number" min={1} max={5} step="0.1" value={settings.overtime_holiday_multiplier} onChange={e => updateField("overtime_holiday_multiplier", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho: 2.5x normal rate</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Min Rest Period (hours between shifts)</Label>
                      <Input type="number" min={1} max={24} value={settings.rest_period_hours} onChange={e => updateField("rest_period_hours", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho standard: 11 consecutive hours</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Rest Days Per Week</Label>
                      <Input type="number" min={0} max={7} value={settings.rest_days_per_week} onChange={e => updateField("rest_days_per_week", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho standard: 1 day per week</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {}
            <TabsContent value="leave" className="space-y-6">
              <Card className="border-border/60">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5 text-accent" /> Leave Entitlements (Lesotho Standards)</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Annual Leave Entitlement (days)</Label>
                      <Input type="number" min={0} value={settings.annual_leave_entitlement_days} onChange={e => updateField("annual_leave_entitlement_days", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho standard: 21 working days/year</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Min Service for Annual Leave (months)</Label>
                      <Input type="number" min={0} max={12} value={settings.annual_leave_min_service_months} onChange={e => updateField("annual_leave_min_service_months", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho: 6 months continuous service</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Sick Leave - Paid Days</Label>
                      <Input type="number" min={0} value={settings.sick_leave_paid_days} onChange={e => updateField("sick_leave_paid_days", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho standard: 9 days/year</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Sick Leave - Unpaid Days</Label>
                      <Input type="number" min={0} value={settings.sick_leave_unpaid_days} onChange={e => updateField("sick_leave_unpaid_days", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho standard: 14 days/year</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Medical Certificate After (days)</Label>
                      <Input type="number" min={0} value={settings.sick_leave_certificate_after_days} onChange={e => updateField("sick_leave_certificate_after_days", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho standard: 2 days</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Maternity Leave (days)</Label>
                      <Input type="number" min={0} value={settings.maternity_leave_days} onChange={e => updateField("maternity_leave_days", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho standard: 90 days (12 weeks)</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Maternity Pay %</Label>
                      <Input type="number" min={0} max={100} value={settings.maternity_leave_paid_percentage} onChange={e => updateField("maternity_leave_paid_percentage", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho standard: 100%</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Paternity Leave (days)</Label>
                      <Input type="number" min={0} value={settings.paternity_leave_days} onChange={e => updateField("paternity_leave_days", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho standard: 5 days</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Family Responsibility Leave (days/year)</Label>
                      <Input type="number" min={0} value={settings.family_responsibility_leave_days} onChange={e => updateField("family_responsibility_leave_days", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho standard: 4 days/year</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Max Consecutive Leave (days)</Label>
                      <Input type="number" min={1} value={settings.max_consecutive_leave_days} onChange={e => updateField("max_consecutive_leave_days", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Maximum continuous leave allowed</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Leave Application Notice (days)</Label>
                      <Input type="number" min={0} value={settings.leave_application_min_days} onChange={e => updateField("leave_application_min_days", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho: 7 days advance notice for annual leave</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Carry Forward Max Days</Label>
                      <Input type="number" min={0} value={settings.carry_forward_max_days} onChange={e => updateField("carry_forward_max_days", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho standard: 5 days to next year</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {}
            <TabsContent value="approval" className="space-y-6">
              <Card className="border-border/60">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Shield className="h-5 w-5 text-success" /> Approval & Rules</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex items-center gap-2">
                      <Switch checked={settings.require_manager_approval} onCheckedChange={v => updateField("require_manager_approval", v)} />
                      <span className="text-sm">Require Manager Approval</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch checked={settings.require_hr_approval} onCheckedChange={v => updateField("require_hr_approval", v)} />
                      <span className="text-sm">Require HR Approval</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch checked={settings.balance_check_required} onCheckedChange={v => updateField("balance_check_required", v)} />
                      <span className="text-sm">Balance Check Required</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch checked={settings.negative_balance_allowed} onCheckedChange={v => updateField("negative_balance_allowed", v)} />
                      <span className="text-sm">Allow Negative Balance</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch checked={settings.allow_employee_cancel} onCheckedChange={v => updateField("allow_employee_cancel", v)} />
                      <span className="text-sm">Allow Employee Cancel</span>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Cancel Before Start (days)</Label>
                      <Input type="number" min={0} value={settings.cancel_before_start_days} onChange={e => updateField("cancel_before_start_days", Number(e.target.value))} />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/60">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Gavel className="h-5 w-5 text-warning" /> Notice Periods (Lesotho Labour Code)</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Probation Notice (weeks)</Label>
                      <Input type="number" min={0} value={settings.notice_period_probation_weeks} onChange={e => updateField("notice_period_probation_weeks", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho: 1 week</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">After Probation Notice (weeks)</Label>
                      <Input type="number" min={0} value={settings.notice_period_after_probation_weeks} onChange={e => updateField("notice_period_after_probation_weeks", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho: 2 weeks</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">After 1 Year Notice (weeks)</Label>
                      <Input type="number" min={0} value={settings.notice_period_after_1_year_weeks} onChange={e => updateField("notice_period_after_1_year_weeks", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho: 4 weeks (1 month)</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Auto-Approve Threshold (days)</Label>
                      <Input type="number" min={0} value={settings.auto_approve_threshold_days} onChange={e => updateField("auto_approve_threshold_days", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">0 disables auto-approval</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Probation Period (months)</Label>
                      <Input type="number" min={0} value={settings.probation_period_months} onChange={e => updateField("probation_period_months", Number(e.target.value))} className="bg-muted/50" />
                      <p className="text-xs text-muted-foreground">Lesotho standard: 3 months max</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {}
            <TabsContent value="notifications" className="space-y-6">
              <Card className="border-border/60">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Mail className="h-5 w-5 text-destructive" /> Email Notifications</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex items-center gap-2">
                      <Switch checked={settings.send_email_notifications} onCheckedChange={v => updateField("send_email_notifications", v)} />
                      <span className="text-sm">Send Email Notifications</span>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium">Email From Name</Label>
                      <Input value={settings.email_from_name || ""} onChange={e => updateField("email_from_name", e.target.value)} placeholder="HR Team" className="bg-muted/50" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Email From Address</Label>
                    <Input type="email" value={settings.email_from_address || ""} onChange={e => updateField("email_from_address", e.target.value)} placeholder="hr@company.com" className="bg-muted/50" />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {}
            <TabsContent value="legal" className="space-y-6">
              <Card className="border-border/60 bg-gradient-to-br from-warning/5 to-transparent">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Scale className="h-5 w-5 text-warning" /> Lesotho Labour Code Compliance</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-3 text-sm">
                    <div className="flex items-start gap-2"><span className="text-warning font-bold">•</span><span>Annual Leave: <strong>21 working days</strong> per year after 6 months continuous service</span></div>
                    <div className="flex items-start gap-2"><span className="text-warning font-bold">•</span><span>Sick Leave: <strong>9 days paid</strong> + <strong>14 days unpaid</strong> per year; medical certificate after 2 days</span></div>
                    <div className="flex items-start gap-2"><span className="text-warning font-bold">•</span><span>Maternity Leave: <strong>90 days (12 weeks)</strong> at 100% pay</span></div>
                    <div className="flex items-start gap-2"><span className="text-warning font-bold">•</span><span>Paternity Leave: <strong>5 days</strong></span></div>
                    <div className="flex items-start gap-2"><span className="text-warning font-bold">•</span><span>Family Responsibility Leave: <strong>4 days</strong> per year</span></div>
                    <div className="flex items-start gap-2"><span className="text-warning font-bold">•</span><span>Working Hours: Max <strong>8 hours/day</strong>, <strong>45 hours/week</strong> (including overtime)</span></div>
                    <div className="flex items-start gap-2"><span className="text-warning font-bold">•</span><span>Overtime: <strong>1.5x</strong> weekday, <strong>2.0x</strong> Sunday, <strong>2.5x</strong> public holiday</span></div>
                    <div className="flex items-start gap-2"><span className="text-warning font-bold">•</span><span>Rest Period: <strong>11 consecutive hours</strong> between shifts, <strong>1 day</strong> rest per week</span></div>
                    <div className="flex items-start gap-2"><span className="text-warning font-bold">•</span><span>Notice Period: <strong>1 week</strong> (probation), <strong>2 weeks</strong> (after probation), <strong>1 month</strong> (after 1 year)</span></div>
                    <div className="flex items-start gap-2"><span className="text-warning font-bold">•</span><span>Leave Carry Forward: Max <strong>5 days</strong> to next leave year</span></div>
                    <div className="flex items-start gap-2"><span className="text-warning font-bold">•</span><span>Leave Application: Minimum <strong>7 days</strong> advance notice for planned leave</span></div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </PageBackground>
  );
};

export default LeaveSettings;
