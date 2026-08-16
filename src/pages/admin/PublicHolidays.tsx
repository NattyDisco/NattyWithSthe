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
import { Plus, Pencil, Trash2, ArrowLeft, Download, MapPin, Search, Bell } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { notifyLeaveEvent } from "@/lib/notifications/leaveNotifications";
import type { Database } from "@/integrations/supabase/types";
import { useCompany } from "@/context/CompanyContext";
import { PageBackground } from "@/components/PageBackground";

type HolidayRow = Database["public"]["Tables"]["public_holidays"]["Row"];
type HolidayInsert = Database["public"]["Tables"]["public_holidays"]["Insert"];
type HolidayUpdate = Database["public"]["Tables"]["public_holidays"]["Update"];

const emptyForm: HolidayInsert & { id?: string } = {
  holiday_name: "",
  holiday_date: "",
  country: "",
  region: "",
  description: "",
  holiday_type: "public",
  is_recurring: true,
  is_active: true,
  is_working_day: false,
  year: new Date().getFullYear(),
  company_id: "",
};

const holidayTypes = [
  { value: "public", label: "Public Holiday" },
  { value: "religious", label: "Religious Holiday" },
  { value: "national", label: "National Holiday" },
  { value: "observance", label: "Observance" },
  { value: "local", label: "Local Holiday" },
];

const presetCountries: Record<string, { name: string; holidays: { month: number; day: number; name: string; type: string }[] }> = {
  LS: {
    name: "Lesotho",
    holidays: [
      { month: 1, day: 1, name: "New Year's Day", type: "public" },
      { month: 3, day: 11, name: "Moshoeshoe I Day", type: "national" },
      { month: 5, day: 1, name: "Workers' Day", type: "public" },
      { month: 5, day: 25, name: "Africa Day", type: "observance" },
      { month: 7, day: 17, name: "King's Birthday", type: "national" },
      { month: 10, day: 4, name: "Independence Day", type: "national" },
      { month: 12, day: 25, name: "Christmas Day", type: "public" },
      { month: 12, day: 26, name: "Boxing Day", type: "public" },
    ],
  },
  ZA: {
    name: "South Africa",
    holidays: [
      { month: 1, day: 1, name: "New Year's Day", type: "public" },
      { month: 3, day: 21, name: "Human Rights Day", type: "public" },
      { month: 4, day: 27, name: "Freedom Day", type: "public" },
      { month: 5, day: 1, name: "Workers' Day", type: "public" },
      { month: 6, day: 16, name: "Youth Day", type: "public" },
      { month: 8, day: 9, name: "National Women's Day", type: "public" },
      { month: 9, day: 24, name: "Heritage Day", type: "public" },
      { month: 12, day: 16, name: "Day of Reconciliation", type: "public" },
      { month: 12, day: 25, name: "Christmas Day", type: "public" },
      { month: 12, day: 26, name: "Day of Goodwill", type: "public" },
    ],
  },
  BW: {
    name: "Botswana",
    holidays: [
      { month: 1, day: 1, name: "New Year's Day", type: "public" },
      { month: 4, day: 1, name: "Independence Day", type: "national" },
      { month: 5, day: 1, name: "Workers' Day", type: "public" },
      { month: 5, day: 14, name: "Sir Seretse Khama Day", type: "national" },
      { month: 7, day: 1, name: "President's Day", type: "public" },
      { month: 9, day: 30, name: "Botswana Day", type: "public" },
      { month: 12, day: 25, name: "Christmas Day", type: "public" },
      { month: 12, day: 26, name: "Boxing Day", type: "public" },
    ],
  },
  NA: {
    name: "Namibia",
    holidays: [
      { month: 1, day: 1, name: "New Year's Day", type: "public" },
      { month: 3, day: 21, name: "Independence Day", type: "national" },
      { month: 5, day: 1, name: "Workers' Day", type: "public" },
      { month: 5, day: 25, name: "Africa Day", type: "observance" },
      { month: 8, day: 26, name: "Heroes' Day", type: "public" },
      { month: 12, day: 25, name: "Christmas Day", type: "public" },
      { month: 12, day: 26, name: "Family Day", type: "public" },
    ],
  },
  US: {
    name: "United States",
    holidays: [
      { month: 1, day: 1, name: "New Year's Day", type: "public" },
      { month: 1, day: 15, name: "Martin Luther King Jr. Day", type: "public" },
      { month: 2, day: 19, name: "Presidents' Day", type: "public" },
      { month: 5, day: 27, name: "Memorial Day", type: "public" },
      { month: 6, day: 19, name: "Juneteenth", type: "public" },
      { month: 7, day: 4, name: "Independence Day", type: "national" },
      { month: 9, day: 2, name: "Labor Day", type: "public" },
      { month: 10, day: 14, name: "Columbus Day", type: "public" },
      { month: 11, day: 11, name: "Veterans Day", type: "public" },
      { month: 11, day: 28, name: "Thanksgiving", type: "public" },
      { month: 12, day: 25, name: "Christmas Day", type: "public" },
    ],
  },
  GB: {
    name: "United Kingdom",
    holidays: [
      { month: 1, day: 1, name: "New Year's Day", type: "public" },
      { month: 3, day: 29, name: "Good Friday", type: "religious" },
      { month: 4, day: 1, name: "Easter Monday", type: "religious" },
      { month: 5, day: 6, name: "Early May Bank Holiday", type: "public" },
      { month: 5, day: 27, name: "Spring Bank Holiday", type: "public" },
      { month: 8, day: 26, name: "Summer Bank Holiday", type: "public" },
      { month: 12, day: 25, name: "Christmas Day", type: "public" },
      { month: 12, day: 26, name: "Boxing Day", type: "public" },
    ],
  },
};

const PublicHolidays = () => {
  const { company } = useCompany();
  const navigate = useNavigate();
  const [holidays, setHolidays] = useState<HolidayRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<HolidayRow | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [countryFilter, setCountryFilter] = useState("");
  const [importing, setImporting] = useState(false);
  const [importYear, setImportYear] = useState(new Date().getFullYear().toString());
  const [search, setSearch] = useState("");

  const companyId = company?.id;

  const filteredHolidays = useMemo(() => {
    if (!search.trim()) return holidays;
    const q = search.toLowerCase();
    return holidays.filter(
      h =>
        h.holiday_name.toLowerCase().includes(q) ||
        h.country.toLowerCase().includes(q) ||
        h.holiday_type.toLowerCase().includes(q) ||
        h.holiday_date.includes(q)
    );
  }, [holidays, search]);

  const exportCSV = () => {
    const headers = ["Name", "Date", "Country", "Type", "Recurring", "Working Day", "Active"];
    const rows = filteredHolidays.map(h => [
      h.holiday_name, h.holiday_date, h.country, h.holiday_type, h.is_recurring ? "Yes" : "No", h.is_working_day ? "Yes" : "No", h.is_active ? "Yes" : "No"
    ]);
    const csv = [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `holidays-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fetchHolidays = async () => {
    if (!companyId) return;
    setLoading(true);
    let query = supabase
      .from("public_holidays")
      .select("*")
      .eq("company_id", companyId)
      .order("holiday_date", { ascending: true });

    if (countryFilter) query = query.eq("country", countryFilter);

    const { data, error } = await query;
    if (error) {
      toast.error("Failed to load holidays");
      console.error(error);
    } else {
      setHolidays(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (companyId) fetchHolidays();
  }, [companyId, countryFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyForm, company_id: companyId || "" });
    setOpen(true);
  };

  const openEdit = (row: HolidayRow) => {
    setEditing(row);
    setForm({
      id: row.id,
      holiday_name: row.holiday_name,
      holiday_date: row.holiday_date,
      country: row.country,
      region: row.region || "",
      description: row.description || "",
      holiday_type: row.holiday_type,
      is_recurring: row.is_recurring,
      is_active: row.is_active,
      is_working_day: row.is_working_day,
      year: row.year,
      company_id: row.company_id,
    });
    setOpen(true);
  };

  const handleAdd = async () => {
    if (!form.holiday_name || !form.holiday_date || !form.country) {
      toast.error("Name, date, and country are required.");
      return;
    }
    setSubmitting(true);
    try {
      const payload: HolidayInsert = {
        holiday_name: form.holiday_name,
        holiday_date: form.holiday_date,
        country: form.country,
        region: form.region || null,
        description: form.description || null,
        holiday_type: form.holiday_type,
        is_recurring: form.is_recurring,
        is_active: form.is_active,
        is_working_day: form.is_working_day,
        year: form.year,
        metadata: null,
        company_id: companyId || "",
      };
      const { error } = await supabase.from("public_holidays").insert(payload);
      if (error) throw error;
      toast.success("Holiday created.");
      await notifyLeaveEvent({
        companyId: companyId || "",
        type: "holiday_created",
        metadata: { holiday_name: form.holiday_name, holiday_date: form.holiday_date },
      });
      setOpen(false);
      fetchHolidays();
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Failed to save.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!editing || !form.holiday_name || !form.holiday_date || !form.country) {
      toast.error("Name, date, and country are required.");
      return;
    }
    setSubmitting(true);
    try {
      const payload: HolidayUpdate = {
        holiday_name: form.holiday_name,
        holiday_date: form.holiday_date,
        country: form.country,
        region: form.region || null,
        description: form.description || null,
        holiday_type: form.holiday_type,
        is_recurring: form.is_recurring,
        is_active: form.is_active,
        is_working_day: form.is_working_day,
        year: form.year,
        metadata: null,
      };
      const { error } = await supabase
        .from("public_holidays")
        .update(payload)
        .eq("id", editing.id);
      if (error) throw error;
      toast.success("Holiday updated.");
      await notifyLeaveEvent({
        companyId: companyId || "",
        type: "holiday_created",
        metadata: { holiday_id: editing?.id, holiday_name: form.holiday_name, holiday_date: form.holiday_date },
      });
      setOpen(false);
      fetchHolidays();
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Failed to save.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("public_holidays").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete.");
    } else {
      toast.success("Deleted.");
      await notifyLeaveEvent({
        companyId: companyId || "",
        type: "holiday_created",
        metadata: { holiday_id: id },
      });
      fetchHolidays();
    }
  };

  const toggleActive = async (row: HolidayRow) => {
    const { error } = await supabase
      .from("public_holidays")
      .update({ is_active: !row.is_active })
      .eq("id", row.id);
    if (error) {
      toast.error("Failed to update status.");
    } else {
      toast.success(`Holiday ${row.is_active ? "deactivated" : "activated"}.`);
      fetchHolidays();
    }
  };

  const importPreset = async (countryCode: string) => {
    if (!companyId) return;
    setImporting(true);
    const preset = presetCountries[countryCode];
    if (!preset) {
      toast.error("Preset not found.");
      setImporting(false);
      return;
    }

    const year = parseInt(importYear) || new Date().getFullYear();
    const toInsert: HolidayInsert[] = preset.holidays.map(h => ({
      holiday_name: h.name,
      holiday_date: `${year}-${String(h.month).padStart(2, "0")}-${String(h.day).padStart(2, "0")}`,
      country: countryCode,
      region: null,
      description: `Imported ${preset.name} preset`,
      holiday_type: h.type,
      is_recurring: true,
      is_active: true,
      is_working_day: false,
      year: year,
      metadata: null,
      company_id: companyId,
    }));

    const { error } = await supabase.from("public_holidays").insert(toInsert);
    if (error) {
      toast.error("Failed to import holidays.");
    } else {
      toast.success(`Imported ${toInsert.length} holidays for ${preset.name}.`);
      fetchHolidays();
    }
    setImporting(false);
  };

  const seed2026Lesotho = async () => {
    if (!companyId) return;
    setImporting(true);
    try {
      const { error } = await supabase.rpc("seed_2026_lesotho_holidays", {
        p_company_id: companyId,
      });
      if (error) throw error;
      toast.success("2026 Lesotho holidays seeded successfully.");
      fetchHolidays();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to seed holidays.";
      toast.error(msg);
    } finally {
      setImporting(false);
    }
  };

  useEffect(() => {
    if (!companyId) return;
    (async () => {
      const { count } = await supabase
        .from("public_holidays")
        .select("*", { count: "exact", head: true })
        .eq("company_id", companyId)
        .eq("country", "LS")
        .eq("year", 2026);
      if ((count || 0) === 0) {
        await seed2026Lesotho();
      }
    })();
  }, [companyId]);

  return (
    <PageBackground variant="leave">
      <div className="space-y-6">
        <Card className="border-border/60">
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-destructive to-warning bg-clip-text text-transparent">Public Holidays</h1>
                <p className="text-muted-foreground mt-1">Manage public holidays by country and region.</p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
                <div className="flex gap-2 items-center">
                  <Input
                    type="number"
                    value={importYear}
                    onChange={e => setImportYear(e.target.value)}
                    className="w-20 h-10"
                    placeholder="Year"
                  />
                  <Select onValueChange={importPreset} disabled={importing}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Import..." />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(presetCountries).map(([code, preset]) => (
                        <SelectItem key={code} value={code}>{preset.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={openAdd} size="lg" className="h-10 sm:h-11 bg-gradient-to-r from-destructive to-warning hover:from-destructive/90 hover:to-warning/90">
                  <Plus className="w-4 h-4 mr-2" /> Add Holiday
                </Button>
              </div>
            </div>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <CardTitle>All Holidays ({filteredHolidays.length})</CardTitle>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search holidays..."
                    className="pl-9 w-56"
                  />
                </div>
                <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5">
                  <Download className="h-4 w-4" /> Export CSV
                </Button>
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <Select value={countryFilter || "all"} onValueChange={v => setCountryFilter(v === "all" ? "" : v)}>
                  <SelectTrigger className="w-40"><SelectValue placeholder="Country" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Countries</SelectItem>
                    {Object.entries(presetCountries).map(([code, preset]) => (
                      <SelectItem key={code} value={code}>{preset.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                    <TableRow>
                      <TableHead className="whitespace-nowrap">Name</TableHead>
                      <TableHead className="whitespace-nowrap">Date</TableHead>
                      <TableHead className="whitespace-nowrap">Country</TableHead>
                      <TableHead className="whitespace-nowrap">Type</TableHead>
                      <TableHead className="whitespace-nowrap">Recurring</TableHead>
                      <TableHead className="whitespace-nowrap">Working Day</TableHead>
                      <TableHead className="whitespace-nowrap">Active</TableHead>
                      <TableHead className="text-right whitespace-nowrap">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredHolidays.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center text-muted-foreground py-12">
                          <div className="flex flex-col items-center gap-2">
                            <Bell className="h-8 w-8 text-muted-foreground/60" />
                            <span>No holidays found. Import from a preset or add manually.</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                    {filteredHolidays.map(h => (
                      <TableRow key={h.id} className="hover:bg-muted/20 transition-colors">
                        <TableCell className="font-medium whitespace-nowrap">{h.holiday_name}</TableCell>
                        <TableCell className="whitespace-nowrap">{h.holiday_date}</TableCell>
                        <TableCell className="whitespace-nowrap"><Badge variant="secondary">{h.country}</Badge></TableCell>
                        <TableCell className="whitespace-nowrap capitalize">{h.holiday_type}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Badge variant={h.is_recurring ? "default" : "outline"}>{h.is_recurring ? "Yes" : "No"}</Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {h.is_working_day ? <Badge variant="secondary">Yes</Badge> : "No"}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Switch checked={h.is_active} onCheckedChange={() => toggleActive(h)} />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button size="sm" variant="ghost" onClick={() => openEdit(h)} className="h-8 w-8 p-0">
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(h.id)}>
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
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle className="text-xl">{editing ? "Edit Holiday" : "Add Holiday"}</DialogTitle>
              <DialogDescription>Add or edit a public holiday observed in your country or region.</DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto min-h-0">
              <div className="grid gap-4 py-2">
              <div className="space-y-1.5 p-3 rounded-xl bg-gradient-to-br from-destructive/5 to-destructive/10 border border-destructive/10">
                <Label className="text-sm font-medium text-destructive">Holiday Name</Label>
                <Input value={form.holiday_name} onChange={e => setForm(p => ({ ...p, holiday_name: e.target.value }))} placeholder="Christmas Day" className="bg-background/80 border-destructive/20 focus:border-destructive" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gradient-to-br from-warning/5 to-warning/10 border border-warning/10">
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-warning">Date</Label>
                  <Input type="date" value={form.holiday_date} onChange={e => setForm(p => ({ ...p, holiday_date: e.target.value }))} className="bg-background/80 border-warning/20 focus:border-warning" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-warning">Year</Label>
                  <Input type="number" value={form.year} onChange={e => setForm(p => ({ ...p, year: Number(e.target.value) }))} className="bg-background/80 border-warning/20 focus:border-warning" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gradient-to-br from-info/5 to-info/10 border border-info/10">
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-info">Country</Label>
                  <Input value={form.country} onChange={e => setForm(p => ({ ...p, country: e.target.value.toUpperCase() }))} placeholder="e.g. LS" className="bg-background/80 border-info/20 focus:border-info" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-info">Region (optional)</Label>
                  <Input value={form.region} onChange={e => setForm(p => ({ ...p, region: e.target.value }))} placeholder="e.g. Maseru" className="bg-background/80 border-info/20 focus:border-info" />
                </div>
              </div>
              <div className="space-y-1.5 p-4 rounded-xl bg-gradient-to-br from-accent/5 to-accent/10 border border-accent/10">
                <Label className="text-sm font-medium text-accent">Type</Label>
                <Select value={form.holiday_type} onValueChange={v => setForm(p => ({ ...p, holiday_type: v }))}>
                  <SelectTrigger className="bg-background/80 border-accent/20 focus:border-accent"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {holidayTypes.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 p-4 rounded-xl bg-gradient-to-br from-primary/5 to-primary/10 border border-primary/10">
                <Label className="text-sm font-medium text-primary">Description (optional)</Label>
                <Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Additional notes..." className="bg-background/80 border-primary/20 focus:border-primary" />
              </div>
              <div className="flex flex-wrap gap-4 p-4 rounded-xl bg-gradient-to-r from-success/5 to-success/10 border border-success/10">
                <div className="flex items-center gap-2">
                  <Switch checked={form.is_recurring} onCheckedChange={v => setForm(p => ({ ...p, is_recurring: v }))} />
                  <span className="text-sm">Recurring</span>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={form.is_working_day} onCheckedChange={v => setForm(p => ({ ...p, is_working_day: v }))} />
                  <span className="text-sm">Working Day</span>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={form.is_active} onCheckedChange={v => setForm(p => ({ ...p, is_active: v }))} />
                  <span className="text-sm">Active</span>
                </div>
              </div>
            </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)} className="h-10">Cancel</Button>
              <Button className="h-11 bg-gradient-to-r from-destructive to-warning hover:from-destructive/90 hover:to-warning/90" onClick={editing ? handleEdit : handleAdd} disabled={submitting}>
                {submitting ? "Saving..." : <>{editing ? "Update" : "Create"} Holiday</>}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </PageBackground>
  );
};

export default PublicHolidays;
