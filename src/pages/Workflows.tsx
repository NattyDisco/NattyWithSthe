import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useEmployees } from "@/context/EmployeeContext";
import { toast } from "sonner";
import {
  Plus,
  Workflow,
  ClipboardCheck,
  AlarmClock,
  ShieldCheck,
  CircleDot,
  ArrowLeft,
} from "lucide-react";
import { PageBackground } from "@/components/PageBackground";

type WorkflowTemplate = Database["public"]["Tables"]["workflow_templates"]["Row"];
type WorkflowRequest = Database["public"]["Tables"]["workflow_requests"]["Row"];

const categories = ["general", "hr", "finance", "operations", "compliance", "it"];
const roles = ["manager", "admin", "super_admin"];
const priorities = ["low", "medium", "high"];
const requestStatuses = ["submitted", "in_review", "approved", "rejected", "cancelled"] as const;

const formatStatus = (value: string) =>
  value.replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());

const addDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const statusClasses: Record<string, string> = {
  submitted: "bg-warning/15 text-warning border-warning/30",
  in_review: "bg-info/15 text-info border-info/30",
  approved: "bg-success/15 text-success border-success/30",
  rejected: "bg-destructive/15 text-destructive border-destructive/30",
  cancelled: "bg-muted text-muted-foreground border-border",
};

const priorityClasses: Record<string, string> = {
  low: "bg-muted text-muted-foreground border-border",
  medium: "bg-info/15 text-info border-info/30",
  high: "bg-destructive/15 text-destructive border-destructive/30",
};

const Workflows = () => {
  const { companyId } = useEmployees();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [templates, setTemplates] = useState<WorkflowTemplate[]>([]);
  const [requests, setRequests] = useState<WorkflowRequest[]>([]);
  const [templateForm, setTemplateForm] = useState({
    name: "",
    description: "",
    request_category: "general",
    approver_role: "manager",
    sla_days: "3",
    is_active: true,
  });
  const [requestForm, setRequestForm] = useState({
    template_id: "",
    title: "",
    request_type: "general",
    requested_by_name: "",
    requested_by_employee_id: "",
    target_department: "",
    priority: "medium",
    due_date: "",
    description: "",
  });

  const fetchData = async () => {
    if (!companyId) {
      setTemplates([]);
      setRequests([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const [templatesRes, requestsRes] = await Promise.all([
      supabase
        .from("workflow_templates")
        .select("*")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false }),
      supabase
        .from("workflow_requests")
        .select("*")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false }),
    ]);

    if (templatesRes.error) toast.error(templatesRes.error.message);
    if (requestsRes.error) toast.error(requestsRes.error.message);

    setTemplates(templatesRes.data ?? []);
    setRequests(requestsRes.data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [companyId]);

  const templateMap = useMemo(
    () => new Map(templates.map((template) => [template.id, template])),
    [templates]
  );

  const activeTemplates = templates.filter((template) => template.is_active);
  const openRequests = requests.filter((request) =>
    ["submitted", "in_review"].includes(request.status)
  );
  const approvedRequests = requests.filter((request) => request.status === "approved");
  const overdueRequests = requests.filter(
    (request) =>
      !!request.due_date &&
      !["approved", "rejected", "cancelled"].includes(request.status) &&
      request.due_date < new Date().toISOString().slice(0, 10)
  );

  const createTemplate = async () => {
    if (!companyId) {
      toast.error("No company selected.");
      return;
    }
    if (!templateForm.name.trim()) {
      toast.warning("Enter a workflow template name.");
      return;
    }

    const { data: userRes } = await supabase.auth.getUser();
    const user = userRes.user;
    if (!user) {
      toast.error("You must be signed in.");
      return;
    }

    const { error } = await supabase.from("workflow_templates").insert({
      company_id: companyId,
      user_id: user.id,
      name: templateForm.name.trim(),
      description: templateForm.description.trim() || null,
      request_category: templateForm.request_category,
      approver_role: templateForm.approver_role,
      sla_days: Number(templateForm.sla_days) || 0,
      is_active: templateForm.is_active,
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Workflow template created.");
    setTemplateForm({
      name: "",
      description: "",
      request_category: "general",
      approver_role: "manager",
      sla_days: "3",
      is_active: true,
    });
    setTemplateOpen(false);
    fetchData();
  };

  const toggleTemplate = async (template: WorkflowTemplate, isActive: boolean) => {
    const { error } = await supabase
      .from("workflow_templates")
      .update({ is_active: isActive })
      .eq("company_id", template.company_id)
      .eq("id", template.id);

    if (error) {
      toast.error(error.message);
      return;
    }

    setTemplates((prev) =>
      prev.map((item) => (item.id === template.id ? { ...item, is_active: isActive } : item))
    );
    toast.success(`Template ${isActive ? "activated" : "paused"}.`);
  };

  const createRequest = async () => {
    if (!companyId) {
      toast.error("No company selected.");
      return;
    }

    const { data: userRes } = await supabase.auth.getUser();
    const user = userRes.user;
    if (!user) {
      toast.error("You must be signed in.");
      return;
    }

    const selectedTemplate =
      requestForm.template_id && requestForm.template_id !== "none"
        ? templateMap.get(requestForm.template_id)
        : null;

    const title = requestForm.title.trim() || selectedTemplate?.name || "";
    if (!title) {
      toast.warning("Enter a request title or choose a template.");
      return;
    }

    const requestType = selectedTemplate?.request_category || requestForm.request_type;
    const dueDate =
      requestForm.due_date ||
      (selectedTemplate && selectedTemplate.sla_days > 0 ? addDays(selectedTemplate.sla_days) : null);

    const { error } = await supabase.from("workflow_requests").insert({
      company_id: companyId,
      user_id: user.id,
      template_id: selectedTemplate?.id ?? null,
      title,
      request_type: requestType,
      description: requestForm.description.trim() || null,
      requested_by_name: requestForm.requested_by_name.trim() || null,
      requested_by_employee_id: requestForm.requested_by_employee_id.trim() || null,
      target_department: requestForm.target_department.trim() || null,
      assigned_role: selectedTemplate?.approver_role ?? null,
      priority: requestForm.priority,
      status: "submitted",
      due_date: dueDate,
      metadata: { source: "workflow_module" },
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Workflow request submitted.");
    setRequestForm({
      template_id: "",
      title: "",
      request_type: "general",
      requested_by_name: "",
      requested_by_employee_id: "",
      target_department: "",
      priority: "medium",
      due_date: "",
      description: "",
    });
    setRequestOpen(false);
    fetchData();
  };

  const updateRequestStatus = async (
    request: WorkflowRequest,
    nextStatus: (typeof requestStatuses)[number]
  ) => {
    const { data: userRes } = await supabase.auth.getUser();
    const user = userRes.user;

    const payload: Database["public"]["Tables"]["workflow_requests"]["Update"] = {
      status: nextStatus,
    };

    if (nextStatus === "approved" || nextStatus === "rejected") {
      payload.approved_at = new Date().toISOString();
      payload.approved_by = user?.id ?? null;
    }

    const { error } = await supabase
      .from("workflow_requests")
      .update(payload)
      .eq("company_id", request.company_id)
      .eq("id", request.id);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(`Request marked as ${formatStatus(nextStatus)}.`);
    fetchData();
  };

  return (
    <PageBackground variant="workflows">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Workflow Automation</h1>
            <p className="text-muted-foreground">
              Create reusable approval templates and track workflow requests in one place.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <Dialog open={templateOpen} onOpenChange={setTemplateOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Plus className="mr-2 h-4 w-4" />
                  New Template
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
<DialogTitle>Create Workflow Template</DialogTitle>
                <DialogDescription>Define a reusable approval workflow template.</DialogDescription>
              </DialogHeader>
                <div className="flex-1 overflow-y-auto min-h-0">
                  <div className="grid gap-4 py-2">
                  <div className="space-y-2">
                    <Label>Template Name</Label>
                    <Input
                      value={templateForm.name}
                      onChange={(e) => setTemplateForm((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder="Leave approval"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea
                      value={templateForm.description}
                      onChange={(e) =>
                        setTemplateForm((prev) => ({ ...prev, description: e.target.value }))
                      }
                      placeholder="Describe when this workflow should be used..."
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-2">
                      <Label>Category</Label>
                      <Select
                        value={templateForm.request_category}
                        onValueChange={(value) =>
                          setTemplateForm((prev) => ({ ...prev, request_category: value }))
                        }
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {categories.map((item) => (
                            <SelectItem key={item} value={item}>{formatStatus(item)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Approver Role</Label>
                      <Select
                        value={templateForm.approver_role}
                        onValueChange={(value) =>
                          setTemplateForm((prev) => ({ ...prev, approver_role: value }))
                        }
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {roles.map((item) => (
                            <SelectItem key={item} value={item}>{formatStatus(item)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>SLA Days</Label>
                      <Input
                        type="number"
                        min="0"
                        value={templateForm.sla_days}
                        onChange={(e) =>
                          setTemplateForm((prev) => ({ ...prev, sla_days: e.target.value }))
                        }
                      />
                    </div>
                   </div>
                  </div>
                </div>
                <DialogFooter>
                 <Button variant="outline" onClick={() => setTemplateOpen(false)} className="h-10">Cancel</Button>
                 <Button onClick={createTemplate} className="w-full sm:w-auto h-11">Save Template</Button>
               </DialogFooter>
             </DialogContent>
            </Dialog>

            <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  New Request
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
<DialogTitle>Submit Workflow Request</DialogTitle>
                <DialogDescription>Fill in the request details and select approvers.</DialogDescription>
              </DialogHeader>
                <div className="flex-1 overflow-y-auto min-h-0">
                  <div className="grid gap-4 py-2">
                  <div className="space-y-2">
                    <Label>Template</Label>
                    <Select
                      value={requestForm.template_id || "none"}
                      onValueChange={(value) =>
                        setRequestForm((prev) => ({
                          ...prev,
                          template_id: value === "none" ? "" : value,
                        }))
                      }
                    >
                      <SelectTrigger><SelectValue placeholder="Optional template" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No template</SelectItem>
                        {activeTemplates.map((template) => (
                          <SelectItem key={template.id} value={template.id}>
                            {template.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Title</Label>
                    <Input
                      value={requestForm.title}
                      onChange={(e) => setRequestForm((prev) => ({ ...prev, title: e.target.value }))}
                      placeholder="Laptop replacement request"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Request Type</Label>
                      <Select
                        value={requestForm.request_type}
                        onValueChange={(value) =>
                          setRequestForm((prev) => ({ ...prev, request_type: value }))
                        }
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {categories.map((item) => (
                            <SelectItem key={item} value={item}>{formatStatus(item)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Priority</Label>
                      <Select
                        value={requestForm.priority}
                        onValueChange={(value) =>
                          setRequestForm((prev) => ({ ...prev, priority: value }))
                        }
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {priorities.map((item) => (
                            <SelectItem key={item} value={item}>{formatStatus(item)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Requested By</Label>
                      <Input
                        value={requestForm.requested_by_name}
                        onChange={(e) =>
                          setRequestForm((prev) => ({ ...prev, requested_by_name: e.target.value }))
                        }
                        placeholder="Employee name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Employee Number</Label>
                      <Input
                        value={requestForm.requested_by_employee_id}
                        onChange={(e) =>
                          setRequestForm((prev) => ({
                            ...prev,
                            requested_by_employee_id: e.target.value,
                          }))
                        }
                        placeholder="EMP-1004"
                      />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Department</Label>
                      <Input
                        value={requestForm.target_department}
                        onChange={(e) =>
                          setRequestForm((prev) => ({ ...prev, target_department: e.target.value }))
                        }
                        placeholder="Operations"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Due Date</Label>
                      <Input
                        type="date"
                        value={requestForm.due_date}
                        onChange={(e) => setRequestForm((prev) => ({ ...prev, due_date: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea
                      value={requestForm.description}
                      onChange={(e) =>
                        setRequestForm((prev) => ({ ...prev, description: e.target.value }))
                      }
                      placeholder="Explain the request, why it matters, and what approval is needed."
                    />
                   </div>
                 </div>
               </div>
               <DialogFooter>
                <Button variant="outline" onClick={() => setRequestOpen(false)} className="h-10">Cancel</Button>
                <Button onClick={createRequest} className="h-10">Submit Request</Button>
              </DialogFooter>
            </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Templates", value: templates.length, icon: Workflow, color: "text-primary", bg: "bg-primary/10" },
            { label: "Active Templates", value: activeTemplates.length, icon: ShieldCheck, color: "text-success", bg: "bg-success/10" },
            { label: "Open Requests", value: openRequests.length, icon: ClipboardCheck, color: "text-info", bg: "bg-info/10" },
            { label: "Overdue", value: overdueRequests.length, icon: AlarmClock, color: "text-warning", bg: "bg-warning/10" },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="flex items-center gap-4 pt-6">
                <div className={`h-12 w-12 rounded-2xl ${s.bg} flex items-center justify-center`}>
                  <s.icon className={`h-6 w-6 ${s.color}`} />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{s.label}</p>
                  <p className="text-2xl font-bold tracking-tight">{s.value}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="templates">Templates</TabsTrigger>
            <TabsTrigger value="requests">Requests</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <div className="grid gap-6 xl:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Top Workflow Templates</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {loading && <p className="text-sm text-muted-foreground">Loading templates...</p>}
                  {!loading && templates.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      No workflow templates yet. Create one to standardize requests and approvals.
                    </p>
                  )}
                  {templates.slice(0, 5).map((template) => (
                    <div key={template.id} className="rounded-xl border p-4 hover:shadow-md transition-all">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold">{template.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {template.description || "No description added yet."}
                          </p>
                        </div>
                        <Badge variant="outline" className={template.is_active ? "text-success border-success/40" : ""}>
                          {template.is_active ? "Active" : "Paused"}
                        </Badge>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                        <Badge variant="secondary">{formatStatus(template.request_category)}</Badge>
                        <Badge variant="secondary">Approver: {formatStatus(template.approver_role)}</Badge>
                        <Badge variant="secondary">SLA: {template.sla_days} day(s)</Badge>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Approval Queue</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {loading && <p className="text-sm text-muted-foreground">Loading requests...</p>}
                  {!loading && requests.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      No workflow requests yet. Submit one to start tracking approvals.
                    </p>
                  )}
                  {requests.slice(0, 5).map((request) => (
                    <div key={request.id} className="rounded-xl border p-4 hover:shadow-md transition-all">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold">{request.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {request.requested_by_name || "Unassigned requester"}
                            {request.target_department ? ` • ${request.target_department}` : ""}
                          </p>
                        </div>
                        <Badge variant="outline" className={statusClasses[request.status] || ""}>
                          {formatStatus(request.status)}
                        </Badge>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                        <Badge variant="secondary">{formatStatus(request.request_type)}</Badge>
                        <Badge variant="outline" className={priorityClasses[request.priority] || ""}>
                          {formatStatus(request.priority)}
                        </Badge>
                        <Badge variant="secondary">
                          {templateMap.get(request.template_id || "")?.name || "Ad hoc"}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="templates">
            <Card>
              <CardHeader>
                <CardTitle>Workflow Templates</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {loading && <p className="text-sm text-muted-foreground">Loading templates...</p>}
                {!loading && templates.length === 0 && (
                  <p className="text-sm text-muted-foreground">No templates created yet.</p>
                )}
                {templates.map((template) => (
                  <div key={template.id} className="rounded-xl border p-4 hover:shadow-md transition-all">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold">{template.name}</p>
                          <Badge variant="secondary">{formatStatus(template.request_category)}</Badge>
                          <Badge variant="outline">Approver: {formatStatus(template.approver_role)}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {template.description || "No description added."}
                        </p>
                        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                          <span>SLA: {template.sla_days} day(s)</span>
                          <span>Created: {new Date(template.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-muted-foreground">
                          {template.is_active ? "Active" : "Paused"}
                        </span>
                        <Switch
                          checked={template.is_active}
                          onCheckedChange={(checked) => toggleTemplate(template, checked)}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="requests">
            <Card>
              <CardHeader>
                <CardTitle>Workflow Requests</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {loading && <p className="text-sm text-muted-foreground">Loading requests...</p>}
                {!loading && requests.length === 0 && (
                  <p className="text-sm text-muted-foreground">No requests submitted yet.</p>
                )}
                {requests.map((request) => (
                  <div key={request.id} className="rounded-xl border p-4 hover:shadow-md transition-all">
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold">{request.title}</p>
                          <Badge variant="outline" className={statusClasses[request.status] || ""}>
                            {formatStatus(request.status)}
                          </Badge>
                          <Badge variant="outline" className={priorityClasses[request.priority] || ""}>
                            {formatStatus(request.priority)}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {request.description || "No request description provided."}
                        </p>
                        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                          <span>Type: {formatStatus(request.request_type)}</span>
                          <span>Requester: {request.requested_by_name || "—"}</span>
                          <span>Employee No: {request.requested_by_employee_id || "—"}</span>
                          <span>Department: {request.target_department || "—"}</span>
                          <span>Approver: {request.assigned_role ? formatStatus(request.assigned_role) : "—"}</span>
                          <span>Due: {request.due_date || "—"}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Template: {templateMap.get(request.template_id || "")?.name || "Ad hoc request"}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-end w-full sm:w-auto mt-4 sm:mt-0">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateRequestStatus(request, "in_review")}
                          disabled={request.status === "in_review"}
                          className="w-full sm:w-auto"
                        >
                          <CircleDot className="mr-2 h-4 w-4" />
                          Mark In Review
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => updateRequestStatus(request, "approved")}
                          disabled={request.status === "approved"}
                          className="w-full sm:w-auto"
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => updateRequestStatus(request, "rejected")}
                          disabled={request.status === "rejected"}
                          className="w-full sm:w-auto"
                        >
                          Reject
                        </Button>
                        {request.status !== "cancelled" && (
                          <>
                            <Separator className="sm:hidden" />
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => updateRequestStatus(request, "cancelled")}
                              className="w-full sm:w-auto"
                            >
                              Cancel
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Card>
          <CardHeader>
            <CardTitle>What this MVP covers</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border p-5 hover:shadow-md transition-all">
              <p className="font-medium mb-1">Reusable templates</p>
              <p className="text-sm text-muted-foreground">
                Standardize approvals for HR, finance, operations, compliance, and IT.
              </p>
            </div>
            <div className="rounded-xl border p-5 hover:shadow-md transition-all">
              <p className="font-medium mb-1">Approval queue</p>
              <p className="text-sm text-muted-foreground">
                Track submitted, in-review, approved, rejected, and cancelled requests.
              </p>
            </div>
            <div className="rounded-xl border p-5 hover:shadow-md transition-all">
              <p className="font-medium mb-1">SLA awareness</p>
              <p className="text-sm text-muted-foreground">
                Use due dates and overdue counts to keep approvals moving on time.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageBackground>
  );
};

export default Workflows;
