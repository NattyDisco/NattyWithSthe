import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Megaphone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: string;
  created_at: string;
  user_id: string;
}

const priorityStyles: Record<string, string> = {
  normal: "bg-muted text-muted-foreground",
  important: "bg-warning/15 text-warning",
  urgent: "bg-destructive/15 text-destructive",
};

const Announcements = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', priority: 'normal' });

  const fetchAnnouncements = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from('announcements')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (data) setAnnouncements(data as Announcement[]);
  };

  useEffect(() => { fetchAnnouncements(); }, []);

  const addAnnouncement = async () => {
    if (!form.title.trim() || !form.content.trim()) { toast.warning("Fill title and content"); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from('announcements').insert({
      title: form.title,
      content: form.content,
      priority: form.priority,
      user_id: user.id,
    } as any);
    if (error) { toast.error("Failed to post"); return; }
    toast.success("Announcement posted");
    setForm({ title: '', content: '', priority: 'normal' });
    setOpen(false);
    fetchAnnouncements();
  };

  const deleteAnnouncement = async (id: string) => {
    await supabase.from('announcements').delete().eq('id', id);
    toast.success("Deleted");
    fetchAnnouncements();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Announcements</h1>
          <p className="text-muted-foreground">Company-wide announcements and notices.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />New Announcement</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Post Announcement</DialogTitle></DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-1">
                <Label>Title</Label>
                <Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Announcement title" />
              </div>
              <div className="space-y-1">
                <Label>Content</Label>
                <Textarea value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} placeholder="Details..." rows={4} />
              </div>
              <div className="space-y-1">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={v => setForm(p => ({ ...p, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="important">Important</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button onClick={addAnnouncement} className="w-full">Post Announcement</Button>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {announcements.length === 0 && (
          <Card><CardContent className="py-12 text-center text-muted-foreground">No announcements yet</CardContent></Card>
        )}
        {announcements.map(a => (
          <Card key={a.id}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-5 w-5 text-primary" />
                  <CardTitle className="text-lg">{a.title}</CardTitle>
                  <Badge variant="outline" className={priorityStyles[a.priority]}>{a.priority}</Badge>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteAnnouncement(a.id)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-foreground whitespace-pre-wrap">{a.content}</p>
              <p className="text-xs text-muted-foreground mt-3">{format(new Date(a.created_at), "PPP 'at' p")}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default Announcements;
