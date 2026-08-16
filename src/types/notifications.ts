export type NotificationType = 'leave_submitted' | 'leave_approved' | 'leave_rejected' | 'leave_cancelled' | 'leave_reminder' | 'policy_updated' | 'balance_expiring' | 'system_announcement';
export type NotificationChannel = 'in_app' | 'email' | 'sms' | 'whatsapp';

export interface Notification {
  id: string;
  company_id: string;
  user_id: string;
  type: NotificationType;
  channel: NotificationChannel;
  title: string;
  message: string;
  data: Record<string, any>;
  is_read: boolean;
  read_at?: string;
  sent_at: string;
  created_at: string;
}

export interface NotificationPreferences {
  id: string;
  company_id: string;
  user_id: string;
  email_enabled: boolean;
  sms_enabled: boolean;
  whatsapp_enabled: boolean;
  in_app_enabled: boolean;
  leave_submitted: boolean;
  leave_approved: boolean;
  leave_rejected: boolean;
  leave_cancelled: boolean;
  policy_updated: boolean;
  balance_expiring: boolean;
  created_at: string;
  updated_at: string;
}
