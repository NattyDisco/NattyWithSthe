import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, ArrowLeft, Tag, Search, Bell } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useCompany } from "@/context/CompanyContext";
import { PageBackground } from "@/components/PageBackground";
import { notifyLeaveEvent } from "@/lib/notifications/leaveNotifications";

type LeaveTypeRow = Database["public"]["Tables"]["leave_types"]["Row"];
type LeaveTypeInsert = Database["public"]["Tables"]["leave_types"]["Insert"];
type LeaveTypeUpdate = Database["public"]["Tables"]["leave_types"]["Update"];

const emptyForm: LeaveTypeInsert & { id?: string } = {
  name: "",
  code: "",
  description: "",
  color: "#6b21a8",
  icon: "calendar",
  is_paid: true,
  requires_approval: true,
  requires_document: false,
  max_consecutive_days: null,
  min_notice_days: 0,
  approval_levels: 1,
  carry_forward_enabled: false,
  carry_forward_max_days: 0,
  carry_forward_expiry_months: 0,
  display_order: 0,
  status: "active",
  is_statutory: false,
  metadata: null,
  company_id: "",
};

const colorOptions = [
  { value: "#6b21a8", label: "Purple" },
  { value: "#0369a1", label: "Blue" },
  { value: "#15803d", label: "Green" },
  { value: "#c2410c", label: "Orange" },
  { value: "#be123c", label: "Pink" },
  { value: "#475569", label: "Slate" },
  { value: "#7c2d12", label: "Brown" },
  { value: "#1e40af", label: "Indigo" },
];

const iconOptions = [
  { value: "calendar", label: "Calendar" },
  { value: "heart", label: "Heart" },
  { value: "baby", label: "Baby" },
  { value: "briefcase", label: "Briefcase" },
  { value: "book-open", label: "Book Open" },
  { value: "umbrella", label: "Umbrella" },
  { value: "stethoscope", label: "Stethoscope" },
  { value: "plane", label: "Plane" },
];

const LeaveTypes = () => {
  const { company } = useCompany();
  const navigate = useNavigate();
  const [types, setTypes] = useState<LeaveTypeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<LeaveTypeRow | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");

  const companyId = company?.id;

  const fetchTypes = async () => {
    if (!companyId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("leave_types")
      .select("*")
      .eq("company_id", companyId)
      .order("display_order", { ascending: true })
      .order("name", { ascending: true });
    if (error) {
      toast.error("Failed to load leave types");
      console.error(error);
    } else {
      setTypes(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (companyId) fetchTypes();
  }, [companyId]);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyForm, company_id: companyId || "" });
    setOpen(true);
  };

  const openEdit = (row: LeaveTypeRow) => {
    setEditing(row);
    setForm({
      id: row.id,
      name: row.name,
      code: row.code,
      description: row.description || "",
      color: row.color,
      icon: row.icon,
      is_paid: row.is_paid,
      requires_approval: row.requires_approval,
      requires_document: row.requires_document,
      max_consecutive_days: row.max_consecutive_days,
      min_notice_days: row.min_notice_days,
      approval_levels: row.approval_levels,
      carry_forward_enabled: row.carry_forward_enabled,
      carry_forward_max_days: row.carry_forward_max_days,
      carry_forward_expiry_months: row.carry_forward_expiry_months,
      display_order: row.display_order,
      status: row.status,
      is_statutory: row.is_statutory,
      metadata: row.metadata,
      company_id: row.company_id,
    });
    setOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.name || !form.code) {
      toast.error("Name and code are required.");
      return;
    }
    setSubmitting(true);
    try {
      const payload: LeaveTypeInsert | LeaveTypeUpdate = {
        name: form.name,
        code: form.code,
        description: form.description || null,
        color: form.color,
        icon: form.icon,
        is_paid: form.is_paid,
        requires_approval: form.requires_approval,
        requires_document: form.requires_document,
        max_consecutive_days: form.max_consecutive_days,
        min_notice_days: form.min_notice_days,
        approval_levels: form.approval_levels,
        carry_forward_enabled: form.carry_forward_enabled,
        carry_forward_max_days: form.carry_forward_max_days,
        carry_forward_expiry_months: form.carry_forward_expiry_months,
        display_order: form.display_order,
        status: form.status,
        is_statutory: form.is_statutory,
        metadata: form.metadata,
        company_id: companyId || "",
      };

      if (editing) {
        const { error } = await supabase
          .from("leave_types")
          .update(payload)
          .eq("id", editing.id);
        if (error) throw error;
        await notifyLeaveEvent({
          companyId: companyId || "",
          type: "leave_type_updated",
          metadata: { leave_type_id: editing.id, name: form.name },
        });
        toast.success("Leave type updated successfully.");
      } else {
        const { error } = await supabase.from("leave_types").insert(payload);
        if (error) throw error;
        await notifyLeaveEvent({
          companyId: companyId || "",
          type: "leave_type_updated",
          metadata: { name: form.name, code: form.code },
        });
        toast.success("Leave type created successfully.");
      }
      setOpen(false);
      fetchTypes();
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Failed to save.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (row: LeaveTypeRow) => {
    const { error } = await supabase
      .from("leave_types")
      .update({ status: row.status === 'active' ? 'inactive' : 'active' })
      .eq("id", row.id);
    if (error) {
      toast.error("Failed to update status.");
    } else {
      toast.success(`Leave type ${row.status === 'active' ? 'deactivated' : 'activated'}.`);
      fetchTypes();
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("leave_types").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete.");
    } else {
      toast.success("Deleted.");
      fetchTypes();
    }
  };

  const filtered = useMemo(() => {
    if (!search.trim()) return types;
    const q = search.toLowerCase();
    return types.filter(
      t => t.name.toLowerCase().includes(q) || t.code.toLowerCase().includes(q) || (t.description || "").toLowerCase().includes(q)
    );
  }, [types, search]);

  return (
    <PageBackground variant="leave">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-info to-primary bg-clip-text text-transparent">Leave Types</h1>
            <p className="text-muted-foreground mt-1">Configure leave categories, rules, and display order.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <Button onClick={openAdd} size="lg" className="h-10 sm:h-11 bg-gradient-to-r from-info to-primary hover:from-info/90 hover:to-primary/90">
              <Plus className="w-4 h-4 mr-2" /> Add Type
            </Button>
          </div>
        </div>

        <Card className="border-border/60">
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <CardTitle className="flex items-center gap-2">
                <Tag className="h-5 w-5 text-info" />
                All Types ({filtered.length})
              </CardTitle>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search types..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="py-12 text-center text-muted-foreground">Loading...</div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="whitespace-nowrap">Name</TableHead>
                      <TableHead className="whitespace-nowrap">Code</TableHead>
                      <TableHead className="whitespace-nowrap">Color</TableHead>
                      <TableHead className="whitespace-nowrap">Paid</TableHead>
                      <TableHead className="whitespace-nowrap">Approval</TableHead>
                      <TableHead className="whitespace-nowrap">Max Days</TableHead>
                      <TableHead className="whitespace-nowrap">Active</TableHead>
                      <TableHead className="text-right whitespace-nowrap">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center text-muted-foreground py-12">
                          <Tag className="h-12 w-12 mx-auto mb-3 opacity-30" />
                          <p>No leave types found.</p>
                        </TableCell>
                      </TableRow>
                    )}
                    {filtered.map(t => (
                      <TableRow key={t.id} className="hover:bg-muted/20 transition-colors">
                        <TableCell className="font-medium whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: t.color }} />
                            {t.name}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Badge variant="secondary">{t.code}</Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <span className="inline-flex items-center gap-2">
                            <span className="h-4 w-4 rounded-full border shadow-sm" style={{ backgroundColor: t.color }} />
                            <span className="text-xs font-mono">{t.color}</span>
                          </span>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Badge variant={t.is_paid ? "default" : "outline"} className={t.is_paid ? "bg-success/15 text-success border-success/30" : ""}>
                            {t.is_paid ? "Paid" : "Unpaid"}
                          </Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {t.requires_approval ? "Yes" : "No"}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {t.max_consecutive_days ?? "—"}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                           <Switch checked={t.status === 'active'} onCheckedChange={() => toggleActive(t)} />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button size="sm" variant="ghost" onClick={() => openEdit(t)} className="h-8 w-8 p-0 hover:bg-info/10 hover:text-info">
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(t.id)}>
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

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-xl">{editing ? "Edit Leave Type" : "Add Leave Type"}</DialogTitle>
              <DialogDescription>Define or edit a leave type category for your organization.</DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto min-h-0">
              <div className="grid gap-4 py-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gradient-to-br from-primary/5 to-primary/10 border border-primary/10">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-primary">Name</Label>
                    <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Annual Leave" className="bg-background/80 border-primary/20 focus:border-primary" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-primary">Code</Label>
                    <Input value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="ANNUAL" className="bg-background/80 border-primary/20 focus:border-primary" />
                  </div>
                </div>
                <div className="space-y-1.5 p-4 rounded-xl bg-gradient-to-br from-info/5 to-info/10 border border-info/10">
                  <Label className="text-sm font-medium text-info">Description</Label>
                  <Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Optional description..." className="bg-background/80 border-info/20 focus:border-info" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gradient-to-br from-accent/5 to-accent/10 border border-accent/10">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-accent">Color</Label>
                    <Select value={form.color} onValueChange={v => setForm(p => ({ ...p, color: v }))}>
                      <SelectTrigger className="bg-background/80 border-accent/20 focus:border-accent"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {colorOptions.map(c => (
                          <SelectItem key={c.value} value={c.value}>
                            <span className="inline-flex items-center gap-2">
                              <span className="h-4 w-4 rounded-full border" style={{ backgroundColor: c.value }} />
                              {c.label}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-accent">Icon</Label>
                    <Select value={form.icon} onValueChange={v => setForm(p => ({ ...p, icon: v }))}>
                      <SelectTrigger className="bg-background/80 border-accent/20 focus:border-accent"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {iconOptions.map(i => (
                          <SelectItem key={i.value} value={i.value}>{i.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gradient-to-br from-warning/5 to-warning/10 border border-warning/10">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-warning">Display Order</Label>
                    <Input type="number" value={form.display_order} onChange={e => setForm(p => ({ ...p, display_order: Number(e.target.value) }))} className="bg-background/80 border-warning/20 focus:border-warning" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-warning">Approval Levels</Label>
                    <Input type="number" min={1} value={form.approval_levels} onChange={e => setForm(p => ({ ...p, approval_levels: Number(e.target.value) }))} className="bg-background/80 border-warning/20 focus:border-warning" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gradient-to-br from-success/5 to-success/10 border border-success/10">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-success">Max Consecutive Days</Label>
                    <Input type="number" value={form.max_consecutive_days ?? ""} onChange={e => setForm(p => ({ ...p, max_consecutive_days: e.target.value ? Number(e.target.value) : null }))} placeholder="Unlimited" className="bg-background/80 border-success/20 focus:border-success" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-success">Min Notice Days</Label>
                    <Input type="number" value={form.min_notice_days} onChange={e => setForm(p => ({ ...p, min_notice_days: Number(e.target.value) }))} className="bg-background/80 border-success/20 focus:border-success" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gradient-to-br from-destructive/5 to-destructive/10 border border-destructive/10">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-destructive">Carry Forward Max Days</Label>
                    <Input type="number" value={form.carry_forward_max_days} onChange={e => setForm(p => ({ ...p, carry_forward_max_days: Number(e.target.value) }))} className="bg-background/80 border-destructive/20 focus:border-destructive" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-destructive">Carry Forward Expiry (months)</Label>
                    <Input type="number" value={form.carry_forward_expiry_months} onChange={e => setForm(p => ({ ...p, carry_forward_expiry_months: Number(e.target.value) }))} className="bg-background/80 border-destructive/20 focus:border-destructive" />
                  </div>
                  <div className="flex items-end">
                    <div className="flex items-center gap-2 pb-2">
                      <Switch checked={form.carry_forward_enabled} onCheckedChange={v => setForm(p => ({ ...p, carry_forward_enabled: v }))} />
                      <span className="text-sm">Carry Forward</span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gradient-to-br from-primary/5 to-accent/10 border border-primary/10">
                  <div className="flex items-center gap-2">
                    <Switch checked={form.is_paid} onCheckedChange={v => setForm(p => ({ ...p, is_paid: v }))} />
                    <span className="text-sm">Is Paid</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch checked={form.requires_approval} onCheckedChange={v => setForm(p => ({ ...p, requires_approval: v }))} />
                    <span className="text-sm">Requires Approval</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-4 rounded-xl bg-gradient-to-r from-info/5 to-info/10 border border-info/10">
                  <Switch checked={form.requires_document} onCheckedChange={v => setForm(p => ({ ...p, requires_document: v }))} />
                  <span className="text-sm">Requires Supporting Document</span>
                </div>
                <div className="flex items-center gap-2 p-4 rounded-xl bg-gradient-to-r from-warning/5 to-warning/10 border border-warning/10">
                  <Switch checked={form.is_statutory} onCheckedChange={v => setForm(p => ({ ...p, is_statutory: v }))} />
                  <span className="text-sm">Statutory Leave</span>
                </div>
                <div className="flex items-center gap-2 p-4 rounded-xl bg-gradient-to-r from-success/5 to-success/10 border border-success/10">
                  <Switch checked={form.status === 'active'} onCheckedChange={v => setForm(p => ({ ...p, status: v ? 'active' : 'inactive' }))} />
                  <span className="text-sm">Active</span>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)} className="h-10">Cancel</Button>
              <Button className="w-full sm:w-auto h-11" onClick={handleSubmit} disabled={submitting}>
                {submitting ? <span className="flex items-center gap-2"><span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />Saving...</span> : <>{editing ? "Update" : "Create"} Leave Type</>}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </PageBackground>
  );
};

export default LeaveTypes;
