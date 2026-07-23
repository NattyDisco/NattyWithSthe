import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { ListTodo, CheckCircle, Clock, AlertTriangle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEmployees } from "@/context/EmployeeContext";

interface Task {
  id: string;
  title: string;
  priority: string;
  category: string;
  completed: boolean;
  assigned_to: string | null;
  due_date: string | null;
}

const COLORS = ["hsl(var(--success))", "hsl(var(--warning))", "hsl(var(--destructive))", "hsl(var(--info))", "hsl(var(--primary))"];

const TaskReports = () => {
  const { companyId } = useEmployees();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from('tasks').select('id, title, priority, category, completed, assigned_to, due_date').eq('company_id', companyId || '');
      if (data) setTasks(data);
      setLoading(false);
    };
    fetch();
  }, [companyId]);

  const completed = tasks.filter(t => t.completed).length;
  const pending = tasks.filter(t => !t.completed).length;
  const highPriority = tasks.filter(t => t.priority === 'high' && !t.completed).length;
  const overdue = tasks.filter(t => !t.completed && t.due_date && new Date(t.due_date) < new Date()).length;

  const statusData = [
    { name: "Completed", value: completed },
    { name: "Pending", value: pending },
  ].filter(d => d.value > 0);

  const priorityData = Object.entries(tasks.reduce((acc, t) => { acc[t.priority] = (acc[t.priority] || 0) + 1; return acc; }, {} as Record<string, number>))
    .map(([name, count]) => ({ name, count }));

  const categoryData = Object.entries(tasks.reduce((acc, t) => { acc[t.category] = (acc[t.category] || 0) + 1; return acc; }, {} as Record<string, number>))
    .map(([name, value]) => ({ name, value }));

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Total Tasks", value: tasks.length, icon: ListTodo, color: "text-foreground" },
          { label: "Completed", value: completed, icon: CheckCircle, color: "text-success" },
          { label: "High Priority", value: highPriority, icon: AlertTriangle, color: "text-warning" },
          { label: "Overdue", value: overdue, icon: Clock, color: "text-destructive" },
        ].map(s => (
          <Card key={s.label}>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm text-muted-foreground">{s.label}</CardTitle>
              <s.icon className={cn("h-5 w-5", s.color)} />
            </CardHeader>
            <CardContent>
              <div className={cn("text-2xl font-bold", s.color)}>{s.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {statusData.length > 0 && (
          <Card>
            <CardHeader><CardTitle>Task Completion</CardTitle></CardHeader>
            <CardContent className="flex justify-center">
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                    {statusData.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {priorityData.length > 0 && (
          <Card>
            <CardHeader><CardTitle>Tasks by Priority</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={priorityData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {categoryData.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Tasks by Category</CardTitle></CardHeader>
          <CardContent className="flex justify-center">
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                  {categoryData.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {tasks.length === 0 && (
        <Card><CardContent className="py-8 text-center text-muted-foreground">No tasks found.</CardContent></Card>
      )}
    </div>
  );
};

export default TaskReports;
