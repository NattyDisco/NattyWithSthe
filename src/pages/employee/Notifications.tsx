import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/employee/PageHeader";
import { SectionCard } from "@/components/employee/StatCard";
import { useEmployeeSession } from "@/hooks/useEmployeeSession";
import { useNotifications } from "@/hooks/useNotifications";
import { fetchAnnouncements, fetchMyLeaves, type AnnouncementRow, type LeaveRow } from "@/lib/employeeApi";
import {
  Bell,
  Megaphone,
  CheckCircle2,
  XCircle,
  Clock,
  CalendarCheck,
  Gift,
  Banknote,
  PartyPopper,
  ArrowLeft,
  MessageSquare,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { PageBackground } from "@/components/PageBackground";
import type { Notification } from "@/types/notifications";

interface Notif {
  id: string;
  icon: any;
  color: string;
  title: string;
  body: string;
  time: string;
  category: string;
  source: "notification" | "announcement" | "leave" | "system";
  isRead?: boolean;
}

const notificationIcons: Record<string, any> = {
  leave_submitted: Clock,
  leave_approved: CheckCircle2,
  leave_rejected: XCircle,
  leave_cancelled: XCircle,
  leave_reminder: CalendarCheck,
  policy_updated: MessageSquare,
  balance_expiring: AlertTriangle,
  system_announcement: Megaphone,
};

const notificationColors: Record<string, string> = {
  leave_submitted: "#eab308",
  leave_approved: "#22c55e",
  leave_rejected: "#ef4444",
  leave_cancelled: "#64748b",
  leave_reminder: "#3b82f6",
  policy_updated: "#6366f1",
  balance_expiring: "#f97316",
  system_announcement: "#6366f1",
};

export default function EmployeeNotifications() {
  const { session } = useEmployeeSession();
  const navigate = useNavigate();
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [leaves, setLeaves] = useState<LeaveRow[]>([]);
  const [loading, setLoading] = useState(false);

  const {
    notifications: dbNotifications,
    unreadCount,
    loading: notifLoading,
    markAsRead,
    markAllAsRead,
  } = useNotifications(session?.id, session?.company_id);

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

    for (const n of dbNotifications) {
      const icon = notificationIcons[n.type] || Bell;
      const color = notificationColors[n.type] || "#6366f1";
      list.push({
        id: `n-${n.id}`,
        icon,
        color,
        title: n.title,
        body: n.message,
        time: n.created_at,
        category: formatNotificationCategory(n.type),
        source: "notification",
        isRead: n.is_read,
      });
    }

    for (const a of announcements) {
      list.push({
        id: `a-${a.id}`,
        icon: Megaphone,
        color: "#6366f1",
        title: a.title,
        body: a.content,
        time: a.created_at,
        category: a.priority === "high" ? "Company Notice" : "HR Announcement",
        source: "announcement",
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
        source: "leave",
      });
    }

    return list.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
  }, [dbNotifications, announcements, leaves]);

  const handleNotificationClick = async (notif: Notif) => {
    if (notif.source === "notification" && notif.id.startsWith("n-")) {
      const dbId = notif.id.replace("n-", "");
      await markAsRead(dbId);
    }
    if (notif.source === "leave" && notif.id.startsWith("l-")) {
      navigate(`/employee/leave/${notif.id.replace("l-", "")}`);
    }
  };

  const unread = unreadCount || notifs.filter((n) => !n.isRead).length;
  const categories = ["All", "HR Announcement", "Company Notice", "Leave Update", "Policy Update", "System"];

  if (!session) return null;

  return (
    <PageBackground variant="employee-notifications">
      <div className="space-y-6">
        <PageHeader
          title="Notifications"
          subtitle={`You have ${unread} unread notification(s).`}
          icon={Bell}
          actions={
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => navigate("/employee/dashboard")} className="gap-1.5">
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              {unread > 0 && (
                <Button variant="ghost" size="sm" onClick={markAllAsRead} className="gap-1.5">
                  Mark all read
                </Button>
              )}
              <Badge variant="secondary" className="gap-1"><Bell className="h-3.5 w-3.5" /> {unread} unread</Badge>
            </div>
          }
        />

        <Tabs defaultValue="All">
          <TabsList className="flex-wrap h-auto p-1 bg-muted/50">
            {categories.map((c) => <TabsTrigger key={c} value={c} className="rounded-xl">{c}</TabsTrigger>)}
          </TabsList>
          {categories.map((c) => (
            <TabsContent key={c} value={c}>
              <SectionCard title={c === "All" ? "All Notifications" : c} icon={Bell}>
                {(notifLoading || loading) ? (
                  <p className="text-sm text-muted-foreground py-4">Loading...</p>
                ) : (
                  <div className="space-y-2">
                    {notifs.filter((n) => c === "All" || n.category === c).map((n) => (
                      <div
                        key={n.id}
                        className={`flex items-start gap-3 rounded-xl border p-3 hover:shadow-md transition-all cursor-pointer ${n.isRead ? "border-border/60 bg-background" : "border-primary/30 bg-primary/5"}`}
                        onClick={() => handleNotificationClick(n)}
                      >
                        <div className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `${n.color}1a`, color: n.color }}>
                          <n.icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-sm truncate">{n.title}</p>
                            {!n.isRead && <span className="h-2 w-2 rounded-full bg-primary shrink-0" />}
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
    </PageBackground>
  );
}

function formatNotificationCategory(type: string): string {
  switch (type) {
    case "leave_submitted":
    case "leave_approved":
    case "leave_rejected":
    case "leave_cancelled":
    case "leave_reminder":
      return "Leave Update";
    case "policy_updated":
      return "Policy Update";
    case "balance_expiring":
      return "Balance Alert";
    case "system_announcement":
      return "System";
    default:
      return "System";
  }
}
