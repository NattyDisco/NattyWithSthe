import { supabase } from "@/integrations/supabase/client";
import { createNotification } from "@/lib/notifications/notificationService";
import { sendEmailNotification } from "@/lib/notifications/emailService";

export type LeaveNotificationType =
  | "leave_submitted"
  | "leave_approved"
  | "leave_rejected"
  | "leave_cancelled"
  | "leave_balance_low"
  | "leave_policy_updated"
  | "leave_type_updated"
  | "leave_settings_updated"
  | "holiday_created"
  | "leave_approval_reminder";

export async function notifyLeaveEvent(input: {
  companyId: string;
  type: LeaveNotificationType;
  actorId?: string;
  actorName?: string;
  employeeId?: string;
  employeeName?: string;
  employeeEmail?: string;
  leaveType?: string;
  startDate?: string;
  endDate?: string;
  comment?: string;
  metadata?: Record<string, any>;
}) {
  const { companyId, type, actorId, actorName, employeeId, employeeName, employeeEmail, leaveType, startDate, endDate, comment, metadata } = input;

  const titles: Record<LeaveNotificationType, string> = {
    leave_submitted: "Leave Request Submitted",
    leave_approved: "Leave Request Approved",
    leave_rejected: "Leave Request Rejected",
    leave_cancelled: "Leave Request Cancelled",
    leave_balance_low: "Low Leave Balance Alert",
    leave_policy_updated: "Leave Policy Updated",
    leave_type_updated: "Leave Type Updated",
    leave_settings_updated: "Leave Settings Updated",
    holiday_created: "Public Holiday Added",
    leave_approval_reminder: "Leave Approval Reminder",
  };

  const messages: Record<LeaveNotificationType, string> = {
    leave_submitted: `${employeeName || "An employee"} submitted a ${leaveType || "leave"} request from ${startDate || ""} to ${endDate || ""}.`,
    leave_approved: `${leaveType || "Leave"} request from ${startDate || ""} to ${endDate || ""} has been approved${comment ? ` with comment: ${comment}` : ""}.`,
    leave_rejected: `${leaveType || "Leave"} request from ${startDate || ""} to ${endDate || ""} has been rejected${comment ? ` with reason: ${comment}` : ""}.`,
    leave_cancelled: `${leaveType || "Leave"} request from ${startDate || ""} to ${endDate || ""} has been cancelled.`,
    leave_balance_low: `${employeeName || "An employee"}'s leave balance is low.`,
    leave_policy_updated: `Leave policy has been updated${actorName ? ` by ${actorName}` : ""}.`,
    leave_type_updated: `Leave type has been updated${actorName ? ` by ${actorName}` : ""}.`,
    leave_settings_updated: `Leave settings have been updated${actorName ? ` by ${actorName}` : ""}.`,
    holiday_created: `A new public holiday has been added${startDate ? ` on ${startDate}` : ""}.`,
    leave_approval_reminder: `You have pending leave approvals awaiting your action.`,
  };

  const message = messages[type];

  try {
    // 1. Notify the employee
    if (employeeId && companyId) {
      await createNotification({
        company_id: companyId,
        employee_id: employeeId,
        type,
        title: titles[type],
        message,
        channel: "in_app",
        data: metadata || {},
      });
    }

    // 2. Notify all admins/managers in the company
    if (companyId && type !== "leave_balance_low") {
      const { data: adminRoles } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("company_id", companyId)
        .in("role", ["super_admin", "admin", "manager"]);

      const adminIds = (adminRoles || []).map((r) => r.user_id).filter((id) => id !== actorId);

      if (adminIds.length > 0) {
        await supabase.from("notifications").insert(
          adminIds.map((adminId) => ({
            company_id: companyId,
            user_id: adminId,
            type,
            title: titles[type],
            message,
            channel: "in_app",
            data: metadata || {},
          }))
        );
      }
    }

    // 3. Send email to employee if email exists
    if (employeeEmail && employeeName && startDate && endDate && ["leave_submitted", "leave_approved", "leave_rejected", "leave_cancelled"].includes(type)) {
      await sendEmailNotification({
        to: employeeEmail,
        subject: titles[type],
        body: `Dear ${employeeName},\n\n${message}\n\n${comment ? `Comment: ${comment}\n\n` : ""}Regards,\nHR Department`,
        companyId,
        userId: employeeId || "",
        notificationType: type,
        metadata: metadata || {},
      });
    }
  } catch (error) {
    console.error("Failed to send leave notification:", error);
  }
}
