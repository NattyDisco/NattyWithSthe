import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useEmployees } from "@/context/EmployeeContext";
import { Plus, Trash2, ListTodo, CheckCircle, Clock, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { PageBackground } from "@/components/PageBackground";

const priorities = [
  { value: "low", label: "Low", color: "bg-muted text-muted-foreground" },
  { value: "medium", label: "Medium", color: "bg-warning/15 text-warning border-warning/30" },
  { value: "high", label: "High", color: "bg-destructive/15 text-destructive border-destructive/30" },
];

const categories = ["general", "hr", "finance", "operations", "compliance", "training"];

interface TaskRecord {
  id: string;
  title: string;
  description: string | null;
  completed: boolean;
  priority: string;
  due_date: string | null;
  assigned_to: string | null;
  category: string;
  user_id: string;
  created_at: string;
}

const Tasks = () => {
  const { companyId } = useEmployees();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', priority: 'medium', due_date: '', assigned_to: '', category: 'general' });

  const fetchTasks = async () => {
    setLoading(true);
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase.from('tasks').select('*').eq('company_id', companyId || '').order('created_at', { ascending: false });
    if (error) {
      toast.error(error.message);
    } else if (data) {
      setTasks(data as TaskRecord[]);
    }
    setLoading(false);
  };

  useEffect(() => { fetchTasks(); }, [companyId]);

  const addTask = async () => {
    if (!form.title.trim()) { toast.warning("Enter a task title"); return; }
    setSubmitting(true);
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      setSubmitting(false);
      toast.error("You must be signed in to add tasks.");
      return;
    }

    const { error } = await supabase.from('tasks').insert({
      company_id: companyId,
      title: form.title,
      description: form.description || null,
      priority: form.priority,
      due_date: form.due_date || null,
      assigned_to: form.assigned_to || null,
      category: form.category,
      user_id: user.id,
    } as any);
    setSubmitting(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Task added");
    setForm({ title: '', description: '', priority: 'medium', due_date: '', assigned_to: '', category: 'general' });
    setOpen(false);
    fetchTasks();
  };

  const toggleTask = async (id: string, completed: boolean) => {
    const { error } = await supabase.from('tasks').update({ completed: !completed }).eq('company_id', companyId || '').eq('id', id);
    if (error) {
      toast.error(error.message);
      return;
    }
    fetchTasks();
  };

  const deleteTask = async (id: string) => {
    const { error } = await supabase.from('tasks').delete().eq('company_id', companyId || '').eq('id', id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Task deleted");
    fetchTasks();
  };

  const getPriorityStyle = (p: string) => priorities.find(pr => pr.value === p)?.color || '';
  const activeTasks = tasks.filter(t => !t.completed);
  const completedTasks = tasks.filter(t => t.completed);

  return (
    <PageBackground variant="tasks">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Task Management</h1>
            <p className="text-muted-foreground">Organize and track your HR tasks.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-2" />New Task</Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader><DialogTitle>Create Task</DialogTitle><DialogDescription>Enter task details and assignees.</DialogDescription></DialogHeader>
              <div className="flex-1 overflow-y-auto min-h-0">
                <div className="grid gap-4 py-2">
                <div className="space-y-1">
                  <Label>Title</Label>
                  <Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Task title" />
                </div>
                <div className="space-y-1">
                  <Label>Description</Label>
                  <Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Optional details..." />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Priority</Label>
                    <Select value={form.priority} onValueChange={v => setForm(p => ({ ...p, priority: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {priorities.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Category</Label>
                    <Select value={form.category} onValueChange={v => setForm(p => ({ ...p, category: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {categories.map(c => <SelectItem key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Due Date</Label>
                    <Input type="date" value={form.due_date} onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label>Assigned To</Label>
                    <Input value={form.assigned_to} onChange={e => setForm(p => ({ ...p, assigned_to: e.target.value }))} placeholder="Name" />
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)} className="h-10">Cancel</Button>
              <Button onClick={addTask} disabled={submitting} className="h-10">
                {submitting ? "Creating..." : "Create Task"}
              </Button>
            </DialogFooter>
          </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {[
            { label: "Total", value: tasks.length, icon: ListTodo, color: "text-info", bg: "bg-info/10" },
            { label: "Active", value: activeTasks.length, icon: Clock, color: "text-warning", bg: "bg-warning/10" },
            { label: "Completed", value: completedTasks.length, icon: CheckCircle, color: "text-success", bg: "bg-success/10" },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">{s.label}</p>
                    <p className="text-3xl font-bold tracking-tight">{s.value}</p>
                  </div>
                  <div className={`h-12 w-12 rounded-2xl ${s.bg} flex items-center justify-center`}>
                    <s.icon className={`h-6 w-6 ${s.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="active">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="active">Active ({activeTasks.length})</TabsTrigger>
            <TabsTrigger value="completed">Completed ({completedTasks.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="active">
            <Card>
              <CardContent className="pt-4 space-y-2">
                {loading && <p className="text-center text-muted-foreground py-8">Loading tasks...</p>}
                {activeTasks.length === 0 && <p className="text-center text-muted-foreground py-8">No active tasks</p>}
                {activeTasks.map(task => (
                  <div key={task.id} className="flex items-start gap-3 py-3 px-3 sm:px-4 rounded-xl hover:bg-muted/50 group border-b last:border-0 transition-colors">
                    <Checkbox checked={false} onCheckedChange={() => toggleTask(task.id, task.completed)} className="mt-1" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium">{task.title}</span>
                        <Badge variant="outline" className={getPriorityStyle(task.priority)}>{task.priority}</Badge>
                        <Badge variant="secondary" className="text-xs">{task.category}</Badge>
                      </div>
                      {task.description && <p className="text-sm text-muted-foreground mt-1">{task.description}</p>}
                      <div className="flex gap-3 mt-1 text-xs text-muted-foreground">
                        {task.due_date && <span>Due: {task.due_date}</span>}
                        {task.assigned_to && <span>→ {task.assigned_to}</span>}
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="h-7 w-7 sm:h-8 sm:w-8 shrink-0 hover:bg-destructive/10 hover:text-destructive opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity" onClick={() => deleteTask(task.id)}>
                      <Trash2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="completed">
            <Card>
              <CardContent className="pt-4 space-y-2">
                {loading && <p className="text-center text-muted-foreground py-8">Loading tasks...</p>}
                {completedTasks.length === 0 && <p className="text-center text-muted-foreground py-8">No completed tasks</p>}
                {completedTasks.map(task => (
                  <div key={task.id} className="flex items-center gap-3 py-2 px-3 sm:px-4 rounded-xl hover:bg-muted/50 group transition-colors">
                    <Checkbox checked={true} onCheckedChange={() => toggleTask(task.id, task.completed)} />
                    <span className="line-through text-muted-foreground flex-1">{task.title}</span>
                    <Button variant="ghost" size="icon" className="h-7 w-7 sm:h-8 sm:w-8 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive transition-opacity" onClick={() => deleteTask(task.id)}>
                      <Trash2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </PageBackground>
  );
};

export default Tasks;
