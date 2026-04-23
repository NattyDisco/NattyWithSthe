import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Bell } from "lucide-react";
import { useSystemSettings } from "@/context/SystemSettingsContext";

const NotificationsSection = () => {
  const { settings, update } = useSystemSettings();
  const Row = ({ k, label, desc }: { k: keyof typeof settings; label: string; desc: string }) => (
    <div className="flex items-center justify-between">
      <div><Label>{label}</Label><p className="text-xs text-muted-foreground">{desc}</p></div>
      <Switch checked={Boolean(settings[k])} onCheckedChange={(v) => update({ [k]: v } as any)} />
    </div>
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg"><Bell className="h-5 w-5" />Notifications</CardTitle>
        <CardDescription>Control what alerts you receive.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Row k="emailNotif" label="Email Notifications" desc="Receive email alerts" />
        <Separator />
        <Row k="docExpiryNotif" label="Document Expiry Alerts" desc="Alerts before documents expire" />
        <Separator />
        <Row k="leaveNotif" label="Leave Request Alerts" desc="Notify on new leave requests" />
        <Separator />
        <Row k="payrollNotif" label="Payroll Notifications" desc="Alerts for payroll processing" />
      </CardContent>
    </Card>
  );
};

export default NotificationsSection;
