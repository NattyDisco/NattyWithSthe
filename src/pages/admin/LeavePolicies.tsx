import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil, Trash2, ArrowLeft, Filter, FileText, Search, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useCompany } from "@/context/CompanyContext";
import { PageBackground } from "@/components/PageBackground";
import { notifyLeaveEvent } from "@/lib/notifications/leaveNotifications";

type PolicyRow = Database["public"]["Tables"]["leave_policies"]["Row"];
type PolicyInsert = Database["public"]["Tables"]["leave_policies"]["Insert"];
type PolicyUpdate = Database["public"]["Tables"]["leave_policies"]["Update"];

const emptyForm: PolicyInsert & { id?: string } = {
  leave_type_id: "",
  country: "",
  region: "",
  employee_category: "",
  effective_from: "",
  effective_to: "",
  entitlement_days: 0,
  entitlement_unit: "working_days",
  accrual_method: "yearly_front_load",
  accrual_amount: 0,
  accrual_frequency: "yearly",
  accrual_cap: null,
  carry_forward_enabled: false,
  carry_forward_max_days: 0,
  carry_forward_expiry_months: 0,
  max_consecutive_days: null,
  min_notice_days: 0,
  min_service_months: 0,
  probation_period_months: 0,
  paid_percentage: 100,
  requires_medical_certificate: false,
  certificate_after_days: 0,
  expiry_after_months: null,
  is_active: true,
  metadata: null,
  company_id: "",
};

const entitlementUnits = [
  { value: "working_days", label: "Working Days" },
  { value: "calendar_days", label: "Calendar Days" },
];

const accrualMethods = [
  { value: "yearly_front_load", label: "Yearly Front-Load" },
  { value: "yearly_back_load", label: "Yearly Back-Load" },
  { value: "monthly", label: "Monthly Accrual" },
  { value: "per_pay_period", label: "Per Pay Period" },
  { value: "prior_year_earnings", label: "Prior Year Earnings" },
  { value: "pro_rata", label: "Pro-Rata" },
];

const accrualFrequencies = [
  { value: "yearly", label: "Yearly" },
  { value: "monthly", label: "Monthly" },
  { value: "biweekly", label: "Bi-weekly" },
  { value: "weekly", label: "Weekly" },
];

const quickTemplates = [
  {
    name: "Annual Leave - Standard",
    icon: "📅",
    data: {
      entitlement_days: 21,
      entitlement_unit: "working_days" as const,
      accrual_method: "yearly_front_load" as const,
      accrual_frequency: "yearly" as const,
      accrual_amount: 21,
      accrual_cap: null,
      carry_forward_enabled: true,
      carry_forward_max_days: 5,
      carry_forward_expiry_months: 12,
      max_consecutive_days: 15,
      min_notice_days: 7,
      requires_medical_certificate: false,
    }
  },
  {
    name: "Sick Leave - Standard",
    icon: "🏥",
    data: {
      entitlement_days: 10,
      entitlement_unit: "working_days" as const,
      accrual_method: "yearly_front_load" as const,
      accrual_frequency: "yearly" as const,
      accrual_amount: 10,
      accrual_cap: null,
      carry_forward_enabled: false,
      carry_forward_max_days: 0,
      carry_forward_expiry_months: 0,
      max_consecutive_days: 5,
      min_notice_days: 0,
      requires_medical_certificate: true,
      certificate_after_days: 3,
    }
  },
  {
    name: "Maternity Leave",
    icon: "👶",
    data: {
      entitlement_days: 90,
      entitlement_unit: "calendar_days" as const,
      accrual_method: "yearly_front_load" as const,
      accrual_frequency: "yearly" as const,
      accrual_amount: 90,
      accrual_cap: null,
      carry_forward_enabled: false,
      carry_forward_max_days: 0,
      carry_forward_expiry_months: 0,
      max_consecutive_days: 90,
      min_notice_days: 30,
      requires_medical_certificate: true,
      certificate_after_days: 0,
    }
  },
];

const LeavePolicies = () => {
  const { company } = useCompany();
  const navigate = useNavigate();
  const [policies, setPolicies] = useState<PolicyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PolicyRow | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [leaveTypes, setLeaveTypes] = useState<Database["public"]["Tables"]["leave_types"]["Row"][]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const [filters, setFilters] = useState({ country: "", leaveType: "", category: "" });

  const companyId = company?.id;

  const fetchPolicies = async () => {
    if (!companyId) {
      setPolicies([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    let query = supabase
      .from("leave_policies")
      .select("*")
      .eq("company_id", companyId)
      .order("effective_from", { ascending: false });

    if (filters.country) query = query.eq("country", filters.country);
    if (filters.leaveType) query = query.eq("leave_type_id", filters.leaveType);
    if (filters.category) query = query.eq("employee_category", filters.category);

    const { data, error } = await query;
    if (error) {
      toast.error("Failed to load policies");
      console.error(error);
    } else {
      setPolicies(data || []);
    }
    setLoading(false);
  };

  const fetchLeaveTypes = async () => {
    if (!companyId) {
      setLeaveTypes([]);
      return;
    }
    const { data } = await supabase.from("leave_types").select("*").eq("company_id", companyId).eq("is_active", true).order("name", { ascending: true });
    setLeaveTypes(data || []);
  };

  useEffect(() => {
    if (companyId) {
      fetchPolicies();
      fetchLeaveTypes();
    }
  }, [companyId, filters.country, filters.leaveType, filters.category]);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyForm, company_id: companyId || "" });
    setOpen(true);
  };

  const openEdit = (row: PolicyRow) => {
    setEditing(row);
    setForm({
      id: row.id,
      leave_type_id: row.leave_type_id,
      country: row.country,
      region: row.region || "",
      employee_category: row.employee_category,
      effective_from: row.effective_from,
      effective_to: row.effective_to || "",
      entitlement_days: row.entitlement_days,
      entitlement_unit: row.entitlement_unit,
      accrual_method: row.accrual_method,
      accrual_amount: row.accrual_amount,
      accrual_frequency: row.accrual_frequency,
      accrual_cap: row.accrual_cap,
      carry_forward_enabled: row.carry_forward_enabled,
      carry_forward_max_days: row.carry_forward_max_days,
      carry_forward_expiry_months: row.carry_forward_expiry_months,
      max_consecutive_days: row.max_consecutive_days,
      min_notice_days: row.min_notice_days,
      min_service_months: row.min_service_months,
      probation_period_months: row.probation_period_months,
      paid_percentage: row.paid_percentage,
      requires_medical_certificate: row.requires_medical_certificate,
      certificate_after_days: row.certificate_after_days,
      expiry_after_months: row.expiry_after_months,
      is_active: row.is_active,
      metadata: row.metadata,
      company_id: row.company_id,
    });
    setOpen(true);
  };

  const applyTemplate = (template: typeof quickTemplates[0]) => {
    if (!companyId) return;
    setForm({
      ...emptyForm,
      company_id: companyId,
      ...template.data,
    });
    setOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.leave_type_id || !form.country || !form.employee_category || !form.effective_from) {
      toast.error("Please fill all required fields.");
      return;
    }
    setSubmitting(true);
    try {
      const payload: PolicyInsert | PolicyUpdate = {
        leave_type_id: form.leave_type_id,
        country: form.country,
        region: form.region || null,
        employee_category: form.employee_category,
        effective_from: form.effective_from,
        effective_to: form.effective_to || null,
        entitlement_days: form.entitlement_days,
        entitlement_unit: form.entitlement_unit,
        accrual_method: form.accrual_method,
        accrual_amount: form.accrual_amount,
        accrual_frequency: form.accrual_frequency,
        accrual_cap: form.accrual_cap,
        carry_forward_enabled: form.carry_forward_enabled,
        carry_forward_max_days: form.carry_forward_max_days,
        carry_forward_expiry_months: form.carry_forward_expiry_months,
        max_consecutive_days: form.max_consecutive_days,
        min_notice_days: form.min_notice_days,
        min_service_months: form.min_service_months,
        probation_period_months: form.probation_period_months,
        paid_percentage: form.paid_percentage,
        requires_medical_certificate: form.requires_medical_certificate,
        certificate_after_days: form.certificate_after_days,
        expiry_after_months: form.expiry_after_months,
        is_active: form.is_active,
        metadata: form.metadata,
        company_id: companyId || "",
      };

      if (editing) {
        const { error } = await supabase
          .from("leave_policies")
          .update(payload)
          .eq("id", editing.id);
        if (error) throw error;
        await notifyLeaveEvent({
          companyId: companyId || "",
          type: "leave_policy_updated",
          metadata: { policy_id: editing.id },
        });
        toast.success("Policy updated successfully.");
      } else {
        const { error } = await supabase.from("leave_policies").insert(payload);
        if (error) throw error;
        await notifyLeaveEvent({
          companyId: companyId || "",
          type: "leave_policy_updated",
          metadata: { country: form.country, employee_category: form.employee_category },
        });
        toast.success("Policy created successfully.");
      }
      setOpen(false);
      fetchPolicies();
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Failed to save.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (row: PolicyRow) => {
    const { error } = await supabase
      .from("leave_policies")
      .update({ is_active: !row.is_active })
      .eq("id", row.id);
    if (error) {
      toast.error("Failed to update status.");
    } else {
      toast.success(`Policy ${row.is_active ? "deactivated" : "activated"}.`);
      fetchPolicies();
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("leave_policies").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete.");
    } else {
      toast.success("Deleted.");
      fetchPolicies();
    }
  };

  const getLeaveTypeName = (id: string) => leaveTypes.find(lt => lt.id === id)?.name || "—";

  const filteredPolicies = useMemo(() => {
    if (!searchQuery.trim()) return policies;
    const q = searchQuery.toLowerCase();
    return policies.filter(p =>
      getLeaveTypeName(p.leave_type_id).toLowerCase().includes(q) ||
      p.country.toLowerCase().includes(q) ||
      p.employee_category.toLowerCase().includes(q)
    );
  }, [policies, searchQuery, leaveTypes]);

  return (
    <PageBackground variant="leave">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-warning to-accent bg-clip-text text-transparent">Leave Policies</h1>
            <p className="text-muted-foreground mt-1">Define leave entitlements and accrual rules by country and category.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <Button onClick={openAdd} size="lg" className="h-10 sm:h-11 bg-gradient-to-r from-warning to-accent hover:from-warning/90 hover:to-accent/90">
              <Plus className="w-4 h-4 mr-2" /> Add Policy
            </Button>
          </div>
        </div>

        {}
        <Card className="border-border/60">
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-warning" />
                All Policies ({filteredPolicies.length})
              </CardTitle>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search policies..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="pl-8 w-40 sm:w-48"
                  />
                </div>
                <div className="flex items-center gap-1 text-sm text-muted-foreground"><Filter className="h-3.5 w-3.5" /> Filters</div>
                <Select value={filters.country || "all"} onValueChange={v => setFilters(p => ({ ...p, country: v === "all" ? "" : v }))}>
                  <SelectTrigger className="w-36"><SelectValue placeholder="Country" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Countries</SelectItem>
                    <SelectItem value="LS">Lesotho</SelectItem>
                    <SelectItem value="ZA">South Africa</SelectItem>
                    <SelectItem value="BW">Botswana</SelectItem>
                    <SelectItem value="NA">Namibia</SelectItem>
                    <SelectItem value="SZ">Eswatini</SelectItem>
                    <SelectItem value="US">United States</SelectItem>
                    <SelectItem value="GB">United Kingdom</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filters.leaveType || "all"} onValueChange={v => setFilters(p => ({ ...p, leaveType: v === "all" ? "" : v }))}>
                  <SelectTrigger className="w-40"><SelectValue placeholder="Leave Type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {leaveTypes.map(lt => (
                      <SelectItem key={lt.id} value={lt.id}>{lt.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  placeholder="Search category..."
                  value={filters.category}
                  onChange={e => setFilters(p => ({ ...p, category: e.target.value }))}
                  className="w-36"
                />
                <Button variant="ghost" size="sm" onClick={() => { setFilters({ country: "", leaveType: "", category: "" }); setSearchQuery(""); }} className="gap-1">
                  <RotateCcw className="h-4 w-4" /> Clear
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="whitespace-nowrap">Leave Type</TableHead>
                      <TableHead className="whitespace-nowrap">Country</TableHead>
                      <TableHead className="whitespace-nowrap">Category</TableHead>
                      <TableHead className="whitespace-nowrap">Effective From</TableHead>
                      <TableHead className="whitespace-nowrap">Entitlement</TableHead>
                      <TableHead className="whitespace-nowrap">Accrual</TableHead>
                      <TableHead className="whitespace-nowrap">Active</TableHead>
                      <TableHead className="text-right whitespace-nowrap">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPolicies.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center text-muted-foreground py-12">
                          <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
                          <p className="mb-4">No policies found. Add your first policy to get started.</p>
                          <div className="flex flex-wrap gap-2 justify-center">
                            {quickTemplates.map((template, idx) => (
                              <Button
                                key={idx}
                                variant="outline"
                                size="sm"
                                onClick={() => applyTemplate(template)}
                                className="gap-2 hover:bg-warning/10 hover:text-warning hover:border-warning/30"
                              >
                                <span>{template.icon}</span>
                                {template.name}
                              </Button>
                            ))}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                    {filteredPolicies.map(p => (
                      <TableRow key={p.id} className="hover:bg-muted/20 transition-colors">
                        <TableCell className="font-medium whitespace-nowrap">{getLeaveTypeName(p.leave_type_id)}</TableCell>
                        <TableCell className="whitespace-nowrap"><Badge variant="secondary">{p.country}</Badge></TableCell>
                        <TableCell className="whitespace-nowrap capitalize">{p.employee_category}</TableCell>
                        <TableCell className="whitespace-nowrap">{p.effective_from}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          <span className="font-medium">{p.entitlement_days}</span>
                          <span className="text-xs text-muted-foreground ml-1">{p.entitlement_unit}</span>
                        </TableCell>
                        <TableCell className="whitespace-nowrap capitalize">{p.accrual_method.replace("_", " ")}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Switch checked={p.is_active} onCheckedChange={() => toggleActive(p)} />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button size="sm" variant="ghost" onClick={() => openEdit(p)} className="h-8 w-8 p-0 hover:bg-warning/10 hover:text-warning">
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(p.id)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {}
        <Card className="border-border/60 bg-gradient-to-br from-warning/5 to-transparent">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-warning" />
              Quick Templates
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">Start with a pre-configured policy template and customize it.</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {quickTemplates.map((template, idx) => (
                <Button
                  key={idx}
                  variant="outline"
                  onClick={() => applyTemplate(template)}
                  className="h-auto py-3 flex flex-col items-center gap-2 hover:bg-warning/10 hover:text-warning hover:border-warning/30"
                >
                  <span className="text-2xl">{template.icon}</span>
                  <span className="text-sm font-medium">{template.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {template.data.entitlement_days} {template.data.entitlement_unit} • {template.data.accrual_method.replace("_", " ")}
                  </span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle className="text-xl">{editing ? "Edit Policy" : "Add Policy"}</DialogTitle>
              <DialogDescription>Configure leave entitlement and accrual rules by country and category.</DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto min-h-0">
              <div className="grid gap-4 py-2">
              {}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-gradient-to-br from-primary/5 to-primary/10 border border-primary/10">
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-primary">Leave Type</Label>
                  <Select value={form.leave_type_id} onValueChange={v => setForm(p => ({ ...p, leave_type_id: v }))}>
                    <SelectTrigger className="bg-background/80 border-primary/20 focus:border-primary"><SelectValue placeholder="Select type" /></SelectTrigger>
                    <SelectContent>
                      {leaveTypes.map(lt => (
                        <SelectItem key={lt.id} value={lt.id}>{lt.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-primary">Country</Label>
                  <Input value={form.country} onChange={e => setForm(p => ({ ...p, country: e.target.value.toUpperCase() }))} placeholder="e.g. LS" className="bg-background/80 border-primary/20 focus:border-primary" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-primary">Employee Category</Label>
                  <Input value={form.employee_category} onChange={e => setForm(p => ({ ...p, employee_category: e.target.value }))} placeholder="e.g. permanent" className="bg-background/80 border-primary/20 focus:border-primary" />
                </div>
              </div>

              {}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gradient-to-br from-info/5 to-info/10 border border-info/10">
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-info">Effective From</Label>
                  <Input type="date" value={form.effective_from} onChange={e => setForm(p => ({ ...p, effective_from: e.target.value }))} className="bg-background/80 border-info/20 focus:border-info" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-info">Effective To (optional)</Label>
                  <Input type="date" value={form.effective_to} onChange={e => setForm(p => ({ ...p, effective_to: e.target.value }))} className="bg-background/80 border-info/20 focus:border-info" />
                </div>
              </div>

              {}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-gradient-to-br from-accent/5 to-accent/10 border border-accent/10">
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-accent">Entitlement</Label>
                  <Input type="number" value={form.entitlement_days} onChange={e => setForm(p => ({ ...p, entitlement_days: Number(e.target.value) }))} className="bg-background/80 border-accent/20 focus:border-accent" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-accent">Unit</Label>
                  <Select value={form.entitlement_unit} onValueChange={v => setForm(p => ({ ...p, entitlement_unit: v }))}>
                    <SelectTrigger className="bg-background/80 border-accent/20 focus:border-accent"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {entitlementUnits.map(u => <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-accent">Paid %</Label>
                  <Input type="number" value={form.paid_percentage} onChange={e => setForm(p => ({ ...p, paid_percentage: Number(e.target.value) }))} className="bg-background/80 border-accent/20 focus:border-accent" />
                </div>
              </div>

              {}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gradient-to-br from-warning/5 to-warning/10 border border-warning/10">
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-warning">Accrual Method</Label>
                  <Select value={form.accrual_method} onValueChange={v => setForm(p => ({ ...p, accrual_method: v }))}>
                    <SelectTrigger className="bg-background/80 border-warning/20 focus:border-warning"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {accrualMethods.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-warning">Accrual Frequency</Label>
                  <Select value={form.accrual_frequency} onValueChange={v => setForm(p => ({ ...p, accrual_frequency: v }))}>
                    <SelectTrigger className="bg-background/80 border-warning/20 focus:border-warning"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {accrualFrequencies.map(f => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gradient-to-br from-success/5 to-success/10 border border-success/10">
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-success">Accrual Amount</Label>
                  <Input type="number" value={form.accrual_amount} onChange={e => setForm(p => ({ ...p, accrual_amount: Number(e.target.value) }))} className="bg-background/80 border-success/20 focus:border-success" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-success">Accrual Cap</Label>
                  <Input type="number" value={form.accrual_cap ?? ""} onChange={e => setForm(p => ({ ...p, accrual_cap: e.target.value ? Number(e.target.value) : null }))} placeholder="Unlimited" className="bg-background/80 border-success/20 focus:border-success" />
                </div>
              </div>

              {}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gradient-to-br from-destructive/5 to-destructive/10 border border-destructive/10">
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-destructive">Max Consecutive Days</Label>
                  <Input type="number" value={form.max_consecutive_days ?? ""} onChange={e => setForm(p => ({ ...p, max_consecutive_days: e.target.value ? Number(e.target.value) : null }))} placeholder="Unlimited" className="bg-background/80 border-destructive/20 focus:border-destructive" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-destructive">Min Notice Days</Label>
                  <Input type="number" value={form.min_notice_days} onChange={e => setForm(p => ({ ...p, min_notice_days: Number(e.target.value) }))} className="bg-background/80 border-destructive/20 focus:border-destructive" />
                </div>
              </div>

              {}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-gradient-to-br from-primary/5 to-accent/10 border border-primary/10">
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium">Min Service Months</Label>
                  <Input type="number" value={form.min_service_months} onChange={e => setForm(p => ({ ...p, min_service_months: Number(e.target.value) }))} className="bg-background/80" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium">Probation Months</Label>
                  <Input type="number" value={form.probation_period_months} onChange={e => setForm(p => ({ ...p, probation_period_months: Number(e.target.value) }))} className="bg-background/80" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium">Expiry After (months)</Label>
                  <Input type="number" value={form.expiry_after_months ?? ""} onChange={e => setForm(p => ({ ...p, expiry_after_months: e.target.value ? Number(e.target.value) : null }))} placeholder="Never" className="bg-background/80" />
                </div>
              </div>

              {}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-gradient-to-br from-info/5 to-primary/10 border border-info/10">
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-info">Certificate After (days)</Label>
                  <Input type="number" value={form.certificate_after_days} onChange={e => setForm(p => ({ ...p, certificate_after_days: Number(e.target.value) }))} className="bg-background/80 border-info/20 focus:border-info" />
                </div>
                <div className="flex items-center gap-2 pb-2">
                  <Switch checked={form.requires_medical_certificate} onCheckedChange={v => setForm(p => ({ ...p, requires_medical_certificate: v }))} />
                  <span className="text-sm">Requires Medical Certificate</span>
                </div>
                <div className="flex items-center gap-2 pb-2">
                  <Switch checked={form.carry_forward_enabled} onCheckedChange={v => setForm(p => ({ ...p, carry_forward_enabled: v }))} />
                  <span className="text-sm">Carry Forward Enabled</span>
                </div>
              </div>

              {form.carry_forward_enabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gradient-to-br from-warning/5 to-accent/10 border border-warning/10">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-warning">Carry Forward Max Days</Label>
                    <Input type="number" value={form.carry_forward_max_days} onChange={e => setForm(p => ({ ...p, carry_forward_max_days: Number(e.target.value) }))} className="bg-background/80 border-warning/20 focus:border-warning" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-warning">Carry Forward Expiry (months)</Label>
                    <Input type="number" value={form.carry_forward_expiry_months} onChange={e => setForm(p => ({ ...p, carry_forward_expiry_months: Number(e.target.value) }))} className="bg-background/80 border-warning/20 focus:border-warning" />
                  </div>
                </div>
              )}

              {}
              <div className="flex items-center gap-2 p-4 rounded-xl bg-gradient-to-r from-success/5 to-success/10 border border-success/10">
                <Switch checked={form.is_active} onCheckedChange={v => setForm(p => ({ ...p, is_active: v }))} />
                <span className="text-sm font-medium">Active</span>
              </div>
            </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)} className="h-10">Cancel</Button>
              <Button className="w-full sm:w-auto h-11" onClick={handleSubmit} disabled={submitting}>
                {submitting ? <span className="flex items-center gap-2"><span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />Saving...</span> : <>{editing ? "Update" : "Create"} Policy</>}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </PageBackground>
  );
};

export default LeavePolicies;
