import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2 } from "lucide-react";

interface Task { id: string; text: string; done: boolean; }

const Tasks = () => {
  const [tasks, setTasks] = useState<Task[]>([
    { id: '1', text: 'Review Q1 performance reports', done: false },
    { id: '2', text: 'Update employee handbook', done: true },
    { id: '3', text: 'Schedule team training session', done: false },
    { id: '4', text: 'Process March payroll', done: false },
  ]);
  const [newTask, setNewTask] = useState('');

  const addTask = () => {
    if (!newTask.trim()) return;
    setTasks(prev => [...prev, { id: Date.now().toString(), text: newTask.trim(), done: false }]);
    setNewTask('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Tasks</h1>
        <p className="text-muted-foreground">Manage your HR tasks and to-dos.</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex gap-2">
            <Input placeholder="Add a new task..." value={newTask} onChange={e => setNewTask(e.target.value)} onKeyDown={e => e.key === 'Enter' && addTask()} />
            <Button onClick={addTask}><Plus className="h-4 w-4 mr-2" />Add</Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {tasks.map(task => (
            <div key={task.id} className="flex items-center gap-3 py-2 px-3 rounded-md hover:bg-muted/50 group">
              <Checkbox checked={task.done} onCheckedChange={() => setTasks(prev => prev.map(t => t.id === task.id ? { ...t, done: !t.done } : t))} />
              <span className={task.done ? "line-through text-muted-foreground flex-1" : "flex-1"}>{task.text}</span>
              <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 h-7 w-7" onClick={() => setTasks(prev => prev.filter(t => t.id !== task.id))}>
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}
          {tasks.length === 0 && <p className="text-center text-muted-foreground py-8">No tasks yet. Add one above!</p>}
        </CardContent>
      </Card>
    </div>
  );
};

export default Tasks;
