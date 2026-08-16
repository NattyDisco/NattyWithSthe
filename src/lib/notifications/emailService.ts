import { anonSupabase } from "@/integrations/supabase/client";

export interface EmailNotificationInput {
  to: string;
  subject: string;
  body: string;
  companyId: string;
  userId: string;
  notificationType: string;
  metadata?: Record<string, any>;
}

export async function sendEmailNotification(input: EmailNotificationInput): Promise<boolean> {
  try {
    const { data, error } = await anonSupabase.functions.invoke("send-notification-email", {
      body: {
        to: input.to,
        subject: input.subject,
        body: input.body,
        company_id: input.companyId,
        user_id: input.userId,
        notification_type: input.notificationType,
        metadata: input.metadata || {},
      },
    });

    if (error) {
      console.error("Email notification error:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Email notification error:", error);
    return false;
  }
}

export interface SmsNotificationInput {
  phoneNumber: string;
  message: string;
  companyId: string;
  userId: string;
  notificationType: string;
  metadata?: Record<string, any>;
}

export async function sendSmsNotification(input: SmsNotificationInput): Promise<boolean> {
  try {
    const { data, error } = await anonSupabase.functions.invoke("send-notification-sms", {
      body: {
        phone_number: input.phoneNumber,
        message: input.message,
        company_id: input.companyId,
        user_id: input.userId,
        notification_type: input.notificationType,
        metadata: input.metadata || {},
      },
    });

    if (error) {
    console.error("SMS notification error:", error);
    return false;
  }

  return true;
  } catch (error) {
    console.error("SMS notification error:", error);
    return false;
  }
}

export async function sendLeaveEmailNotification(input: {
  companyId: string;
  userId: string;
  type: "leave_submitted" | "leave_approved" | "leave_rejected" | "leave_cancelled";
  employeeName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  status: string;
  comment?: string;
}): Promise<boolean> {
  const subjects: Record<string, string> = {
    leave_submitted: "Leave Request Submitted",
    leave_approved: "Leave Request Approved",
    leave_rejected: "Leave Request Rejected",
    leave_cancelled: "Leave Request Cancelled",
  };

  const messages: Record<string, string> = {
    leave_submitted: `Dear ${input.employeeName},\n\nYour ${input.leaveType} request from ${input.startDate} to ${input.endDate} has been submitted for approval.\n\nYou will be notified once it is reviewed.`,
    leave_approved: `Dear ${input.employeeName},\n\nYour ${input.leaveType} request from ${input.startDate} to ${input.endDate} has been approved.\n\n${input.comment ? `Comment: ${input.comment}` : ""}`,
    leave_rejected: `Dear ${input.employeeName},\n\nYour ${input.leaveType} request from ${input.startDate} to ${input.endDate} has been rejected.\n\n${input.comment ? `Reason: ${input.comment}` : ""}`,
    leave_cancelled: `Dear ${input.employeeName},\n\nYour ${input.leaveType} request from ${input.startDate} to ${input.endDate} has been cancelled.`,
  };

  const { data: profile } = await anonSupabase
    .from("profiles")
    .select("email")
    .eq("user_id", input.userId)
    .maybeSingle();

  if (!profile?.email) return false;

  return sendEmailNotification({
    to: profile.email,
    subject: subjects[input.type] || "Leave Update",
    body: messages[input.type] || "Your leave request has been updated.",
    companyId: input.companyId,
    userId: input.userId,
    notificationType: input.type,
    metadata: {
      leave_type: input.leaveType,
      start_date: input.startDate,
      end_date: input.endDate,
      status: input.status,
      comment: input.comment,
    },
  });
}
