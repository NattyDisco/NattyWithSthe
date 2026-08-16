import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useEmployees } from "@/context/EmployeeContext";
import { Plus, Megaphone, Trash2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { PageBackground } from "@/components/PageBackground";
import { createNotificationForAllEmployees } from "@/lib/notifications/notificationService";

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
  important: "bg-warning/15 text-warning border-warning/30",
  urgent: "bg-destructive/15 text-destructive border-destructive/30",
};

const Announcements = () => {
  const { companyId } = useEmployees();
  const navigate = useNavigate();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', priority: 'normal' });

  const fetchAnnouncements = async () => {
    setLoading(true);
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('announcements')
      .select('*')
      .eq('company_id', companyId || '')
      .order('created_at', { ascending: false });
    if (data) setAnnouncements(data as Announcement[]);
    setLoading(false);
  };

  useEffect(() => { fetchAnnouncements(); }, [companyId]);

  const addAnnouncement = async () => {
    if (!form.title.trim() || !form.content.trim()) { toast.warning("Fill title and content"); return; }
    setSubmitting(true);
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      setSubmitting(false);
      toast.error("You must be signed in to post announcements.");
      return;
    }
    const { error } = await supabase.from('announcements').insert({
      company_id: companyId,
      title: form.title,
      content: form.content,
      priority: form.priority,
      user_id: user.id,
    } as any);
    setSubmitting(false);
    if (error) { toast.error(error.message); return; }

    if (companyId) {
      try {
        await createNotificationForAllEmployees({
          company_id: companyId,
          type: "system_announcement",
          title: form.title,
          message: form.content,
          channel: "in_app",
        });
      } catch (e) {
        console.error("Failed to send notifications to employees:", e);
      }
    }

    toast.success("Announcement posted and notifications sent to all employees");
    setForm({ title: '', content: '', priority: 'normal' });
    setOpen(false);
    fetchAnnouncements();
  };

  const deleteAnnouncement = async (id: string) => {
    const { error } = await supabase.from('announcements').delete().eq('company_id', companyId || '').eq('id', id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Deleted");
    fetchAnnouncements();
  };

  return (
    <PageBackground variant="announcements">
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Announcements</h1>
            <p className="text-muted-foreground">Company-wide announcements and notices.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-2" />New Announcement</Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader><DialogTitle>Post Announcement</DialogTitle></DialogHeader>
              <div className="flex-1 overflow-y-auto min-h-0">
                <div className="grid gap-4 py-2">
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
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)} className="h-10">Cancel</Button>
                <Button onClick={addAnnouncement} className="w-full sm:w-auto" disabled={submitting}>
                  {submitting ? "Posting..." : "Post Announcement"}
                </Button>
              </DialogFooter>
            </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="space-y-4">
          {loading && (
            <Card><CardContent className="py-12 text-center text-muted-foreground">Loading announcements...</CardContent></Card>
          )}
          {announcements.length === 0 && (
            <Card><CardContent className="py-12 text-center text-muted-foreground">No announcements yet</CardContent></Card>
          )}
          {announcements.map(a => (
            <Card key={a.id} className="hover:shadow-lg transition-all duration-300">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                      <Megaphone className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{a.title}</CardTitle>
                      <Badge variant="outline" className={priorityStyles[a.priority]}>{a.priority}</Badge>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive" onClick={() => deleteAnnouncement(a.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{a.content}</p>
                <p className="text-xs text-muted-foreground mt-3">{format(new Date(a.created_at), "PPP 'at' p")}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </PageBackground>
  );
};

export default Announcements;
