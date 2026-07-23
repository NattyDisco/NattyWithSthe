import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useEmployees } from "@/context/EmployeeContext";
import { Plus, Trash2, ListTodo, CheckCircle, Clock } from "lucide-react";
import { toast } from "sonner";

const priorities = [
  { value: "low", label: "Low", color: "bg-muted text-muted-foreground" },
  { value: "medium", label: "Medium", color: "bg-warning/15 text-warning" },
  { value: "high", label: "High", color: "bg-destructive/15 text-destructive" },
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Task Management</h1>
          <p className="text-muted-foreground">Organize and track your HR tasks.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />New Task</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Create Task</DialogTitle></DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-1">
                <Label>Title</Label>
                <Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Task title" />
              </div>
              <div className="space-y-1">
                <Label>Description</Label>
                <Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Optional details..." />
              </div>
              <div className="grid grid-cols-2 gap-3">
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
              <div className="grid grid-cols-2 gap-3">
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
            <Button onClick={addTask} className="w-full" disabled={submitting}>
              {submitting ? "Creating..." : "Create Task"}
            </Button>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <ListTodo className="h-8 w-8 text-info" />
            <div><p className="text-sm text-muted-foreground">Total</p><p className="text-2xl font-bold">{tasks.length}</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <Clock className="h-8 w-8 text-warning" />
            <div><p className="text-sm text-muted-foreground">Active</p><p className="text-2xl font-bold">{activeTasks.length}</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <CheckCircle className="h-8 w-8 text-success" />
            <div><p className="text-sm text-muted-foreground">Completed</p><p className="text-2xl font-bold">{completedTasks.length}</p></div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">Active ({activeTasks.length})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({completedTasks.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="active">
          <Card>
            <CardContent className="pt-4 space-y-2">
              {loading && <p className="text-center text-muted-foreground py-8">Loading tasks...</p>}
              {activeTasks.length === 0 && <p className="text-center text-muted-foreground py-8">No active tasks</p>}
              {activeTasks.map(task => (
                <div key={task.id} className="flex items-start gap-3 py-3 px-3 rounded-md hover:bg-muted/50 group border-b last:border-0">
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
                  <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 h-7 w-7 shrink-0" onClick={() => deleteTask(task.id)}>
                    <Trash2 className="h-3 w-3" />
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
                <div key={task.id} className="flex items-center gap-3 py-2 px-3 rounded-md hover:bg-muted/50 group">
                  <Checkbox checked={true} onCheckedChange={() => toggleTask(task.id, task.completed)} />
                  <span className="line-through text-muted-foreground flex-1">{task.title}</span>
                  <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 h-7 w-7" onClick={() => deleteTask(task.id)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Tasks;
