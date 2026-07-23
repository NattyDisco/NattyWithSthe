import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/employee/PageHeader";
import { SectionCard } from "@/components/employee/StatCard";
import { useEmployeeSession } from "@/hooks/useEmployeeSession";
import { fetchAnnouncements, fetchMyLeaves, type AnnouncementRow, type LeaveRow } from "@/lib/employeeApi";
import { Bell, Megaphone, CheckCircle2, XCircle, Clock, CalendarCheck, Gift, Banknote, PartyPopper } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Notif {
  id: string;
  icon: any;
  color: string;
  title: string;
  body: string;
  time: string;
  category: string;
}

export default function EmployeeNotifications() {
  const { session } = useEmployeeSession();
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [leaves, setLeaves] = useState<LeaveRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session?.id || !session?.company_id) return;
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const [ann, lv] = await Promise.all([
          fetchAnnouncements(session.company_id, 30),
          fetchMyLeaves(session.id, session.company_id),
        ]);
        if (active) { setAnnouncements(ann); setLeaves(lv); }
      } catch (e) {
        console.error(e);
        toast.error("Failed to load notifications");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [session?.id, session?.company_id]);

  const notifs = useMemo<Notif[]>(() => {
    const list: Notif[] = [];

    for (const a of announcements) {
      list.push({
        id: `a-${a.id}`,
        icon: Megaphone,
        color: "#6366f1",
        title: a.title,
        body: a.content,
        time: a.created_at,
        category: a.priority === "high" ? "Company Notice" : "HR Announcement",
      });
    }

    for (const l of leaves) {
      const isApproved = l.status === "approved";
      const isRejected = l.status === "rejected";
      list.push({
        id: `l-${l.id}`,
        icon: isApproved ? CheckCircle2 : isRejected ? XCircle : Clock,
        color: isApproved ? "#22c55e" : isRejected ? "#ef4444" : "#eab308",
        title: `Leave ${l.status}: ${l.type}`,
        body: `Your leave from ${l.start_date} to ${l.end_date} was ${l.status}.`,
        time: l.created_at,
        category: "Leave Update",
      });
    }

    // Demo-style system reminders (holidays / birthdays / payslip) derived
    // from current date so the center feels alive.
    const now = new Date();
    list.push({
      id: "sys-payslip",
      icon: Banknote,
      color: "#3b82f6",
      title: "Payslip Available",
      body: `Your payslip for ${now.toLocaleDateString(undefined, { month: "long", year: "numeric" })} is ready to view in Documents.`,
      time: now.toISOString(),
      category: "Payslip",
    });
    list.push({
      id: "sys-holiday",
      icon: PartyPopper,
      color: "#a855f7",
      title: "Upcoming Holiday",
      body: "A public holiday is approaching. Plan your leave accordingly.",
      time: now.toISOString(),
      category: "Holiday",
    });
    list.push({
      id: "sys-birthday",
      icon: Gift,
      color: "#ec4899",
      title: "Birthday Wishes",
      body: "Happy Birthday to a colleague! Celebrate the team spirit today.",
      time: now.toISOString(),
      category: "Birthday",
    });

    return list.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
  }, [announcements, leaves]);

  const unread = notifs.length;
  const categories = ["All", "HR Announcement", "Company Notice", "Leave Update", "Payslip", "Holiday", "Birthday"];

  if (!session) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle={`You have ${unread} notification(s). Attendance, leave, HR and company updates.`}
        icon={Bell}
        actions={<Badge variant="secondary" className="gap-1"><Bell className="h-3.5 w-3.5" /> {unread} total</Badge>}
      />

      <Tabs defaultValue="All">
        <TabsList className="flex-wrap h-auto">
          {categories.map((c) => <TabsTrigger key={c} value={c}>{c}</TabsTrigger>)}
        </TabsList>
        {categories.map((c) => (
          <TabsContent key={c} value={c}>
            <SectionCard title={c === "All" ? "All Notifications" : c} icon={Bell}>
              {loading ? (
                <p className="text-sm text-muted-foreground py-4">Loading...</p>
              ) : (
                <div className="space-y-2">
                  {notifs.filter((n) => c === "All" || n.category === c).map((n) => (
                    <div key={n.id} className="flex items-start gap-3 rounded-lg border border-border/60 p-3">
                      <div className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `${n.color}1a`, color: n.color }}>
                        <n.icon className="h-4.5 w-4.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm truncate">{n.title}</p>
                          <Badge variant="outline" className="shrink-0 text-[10px]">{n.category}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{n.body}</p>
                        <p className="text-[11px] text-muted-foreground/70 mt-0.5">{new Date(n.time).toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                  {notifs.filter((n) => c === "All" || n.category === c).length === 0 && (
                    <p className="text-sm text-muted-foreground py-4">No notifications in this category.</p>
                  )}
                </div>
              )}
            </SectionCard>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
