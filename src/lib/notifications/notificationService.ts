import { anonSupabase } from "@/integrations/supabase/client";
import type { Notification, NotificationPreferences, NotificationType, NotificationChannel } from "@/types/notifications";

export async function createNotification(input: {
  company_id: string;
  user_id?: string | null;
  employee_id?: string | null;
  type: NotificationType;
  title: string;
  message: string;
  channel?: NotificationChannel;
  data?: Record<string, any>;
}): Promise<Notification> {
  const { data, error } = await anonSupabase
    .from("notifications")
    .insert({
      company_id: input.company_id,
      user_id: input.user_id || null,
      employee_id: input.employee_id || null,
      type: input.type,
      title: input.title,
      message: input.message,
      channel: input.channel || "in_app",
      data: input.data || {},
    })
    .select()
    .single();

  if (error) throw error;
  return data as Notification;
}

export async function fetchNotifications(userId: string, companyId: string, limit = 50, employeeId?: string): Promise<Notification[]> {
  let q = anonSupabase
    .from("notifications")
    .select("*")
    .eq("company_id", companyId);

  if (employeeId) {
    q = q.eq("employee_id", employeeId);
  } else {
    q = q.eq("user_id", userId);
  }

  q = q.order("created_at", { ascending: false }).limit(limit);

  const { data, error } = await q;
  if (error) throw error;
  return (data || []) as Notification[];
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  const { error } = await anonSupabase
    .from("notifications")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("id", notificationId);

  if (error) throw error;
}

export async function markAllNotificationsAsRead(userId: string, companyId: string, employeeId?: string): Promise<void> {
  let q = anonSupabase
    .from("notifications")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("company_id", companyId)
    .eq("is_read", false);

  if (employeeId) {
    q = q.eq("employee_id", employeeId);
  } else {
    q = q.eq("user_id", userId);
  }

  const { error } = await q;
  if (error) throw error;
}

export async function fetchNotificationPreferences(userId: string, companyId: string): Promise<NotificationPreferences | null> {
  const { data, error } = await anonSupabase
    .from("notification_preferences")
    .select("*")
    .eq("user_id", userId)
    .eq("company_id", companyId)
    .maybeSingle();

  if (error) throw error;
  return data as NotificationPreferences | null;
}

export async function updateNotificationPreferences(
  userId: string,
  companyId: string,
  prefs: Partial<NotificationPreferences>
): Promise<NotificationPreferences> {
  const { data, error } = await anonSupabase
    .from("notification_preferences")
    .upsert({
      user_id: userId,
      company_id: companyId,
      ...prefs,
    })
    .select()
    .single();

  if (error) throw error;
  return data as NotificationPreferences;
}

export async function getUnreadCount(userId: string, companyId: string, employeeId?: string): Promise<number> {
  let q = anonSupabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("company_id", companyId)
    .eq("is_read", false);

  if (employeeId) {
    q = q.eq("employee_id", employeeId);
  } else {
    q = q.eq("user_id", userId);
  }

  const { count, error } = await q;
  if (error) throw error;
  return count || 0;
}

export async function createNotificationForAllEmployees(input: {
  company_id: string;
  type: NotificationType;
  title: string;
  message: string;
  channel?: NotificationChannel;
  data?: Record<string, any>;
}): Promise<Notification[]> {
  const { data: employees } = await anonSupabase
    .from("employees")
    .select("id")
    .eq("company_id", input.company_id)
    .eq("status", "active");

  const empIds = (employees || []).map(e => e.id);
  if (empIds.length === 0) return [];

  const rows = empIds.map(employee_id => ({
    company_id: input.company_id,
    employee_id,
    type: input.type,
    title: input.title,
    message: input.message,
    channel: input.channel || "in_app",
    data: input.data || {},
  }));

  const { data, error } = await anonSupabase
    .from("notifications")
    .insert(rows)
    .select();

  if (error) throw error;
  return (data || []) as Notification[];
}

export async function deleteNotification(notificationId: string): Promise<void> {
  const { error } = await anonSupabase
    .from("notifications")
    .delete()
    .eq("id", notificationId);

  if (error) throw error;
}

export async function deleteAllReadNotifications(userId: string, companyId: string, employeeId?: string): Promise<void> {
  let q = anonSupabase
    .from("notifications")
    .delete()
    .eq("company_id", companyId)
    .eq("is_read", true);

  if (employeeId) {
    q = q.eq("employee_id", employeeId);
  } else {
    q = q.eq("user_id", userId);
  }

  const { error } = await q;
  if (error) throw error;
}
