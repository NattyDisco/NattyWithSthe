import { anonSupabase } from "@/integrations/supabase/client";

export async function sendSmsNotification(input: {
  phoneNumber: string;
  message: string;
  companyId: string;
  userId: string;
  notificationType: string;
  metadata?: Record<string, any>;
}): Promise<boolean> {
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

export async function sendLeaveSmsNotification(input: {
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
  const messages: Record<string, string> = {
    leave_submitted: `Your ${input.leaveType} request from ${input.startDate} to ${input.endDate} has been submitted for approval.`,
    leave_approved: `Your ${input.leaveType} request from ${input.startDate} to ${input.endDate} has been approved.`,
    leave_rejected: `Your ${input.leaveType} request from ${input.startDate} to ${input.endDate} has been rejected.`,
    leave_cancelled: `Your ${input.leaveType} request from ${input.startDate} to ${input.endDate} has been cancelled.`,
  };

  const { data: profile } = await anonSupabase
    .from("profiles")
    .select("phone")
    .eq("user_id", input.userId)
    .maybeSingle();

  if (!profile?.phone) return false;

  return sendSmsNotification({
    phoneNumber: profile.phone,
    message: messages[input.type] || "Your leave request has been updated.",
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
