import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  fetchNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  fetchNotificationPreferences,
  updateNotificationPreferences,
  getUnreadCount,
  deleteNotification,
  deleteAllReadNotifications,
} from "@/lib/notifications/notificationService";
import type { Notification, NotificationPreferences } from "@/types/notifications";

export function useNotifications(userId: string | undefined, companyId: string | undefined) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!userId || !companyId) return;
    setLoading(true);
    try {
      const [notifs, prefs, count] = await Promise.all([
        fetchNotifications(userId, companyId, 50, userId),
        fetchNotificationPreferences(userId, companyId),
        getUnreadCount(userId, companyId),
      ]);
      setNotifications(notifs);
      setPreferences(prefs);
      setUnreadCount(count);
    } catch (error) {
      console.error("Failed to load notifications:", error);
    } finally {
      setLoading(false);
    }
  }, [userId, companyId]);

  useEffect(() => {
    load();
  }, [load]);

  const markAsRead = async (notificationId: string) => {
    await markNotificationAsRead(notificationId);
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, is_read: true, read_at: new Date().toISOString() } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  };

  const markAllAsRead = async () => {
    if (!userId || !companyId) return;
    await markAllNotificationsAsRead(userId, companyId, userId);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true, read_at: new Date().toISOString() })));
    setUnreadCount(0);
    toast.success("All notifications marked as read");
  };

  const remove = async (notificationId: string) => {
    await deleteNotification(notificationId);
    setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
  };

  const clearRead = async () => {
    if (!userId || !companyId) return;
    await deleteAllReadNotifications(userId, companyId, userId);
    setNotifications((prev) => prev.filter((n) => !n.is_read));
    toast.success("Read notifications cleared");
  };

  const updatePrefs = async (newPrefs: Partial<NotificationPreferences>) => {
    if (!userId || !companyId) return;
    const updated = await updateNotificationPreferences(userId, companyId, newPrefs);
    setPreferences(updated);
  };

  return {
    notifications,
    preferences,
    unreadCount,
    loading,
    refresh: load,
    markAsRead,
    markAllAsRead,
    remove,
    clearRead,
    updatePrefs,
  };
}
