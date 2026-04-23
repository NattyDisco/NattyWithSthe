import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Database, Download, Upload, Loader2, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import { useSystemSettings } from "@/context/SystemSettingsContext";

const TABLES = ["employees", "attendance", "leave_requests", "documents", "tasks", "announcements", "products", "sales", "sale_items", "vip_customers", "vip_transactions"] as const;

const DataSection = () => {
  const { settings, update } = useSystemSettings();
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const dump: Record<string, any> = { exportedAt: new Date().toISOString(), version: 1 };
      for (const t of TABLES) {
        const { data, error } = await supabase.from(t as any).select("*");
        if (error) throw error;
        dump[t] = data || [];
      }
      const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Backup downloaded");
    } catch (err: any) {
      toast.error(err.message || "Export failed");
    } finally { setExporting(false); }
  };

  const handleClearLocal = () => {
    if (!confirm("Clear all locally cached settings and preferences? This won't delete your account data.")) return;
    const keep = ["sb-rxltmoqzvqcwchrmzgaf-auth-token"];
    Object.keys(localStorage).forEach(k => { if (!keep.includes(k)) localStorage.removeItem(k); });
    toast.success("Local cache cleared");
    setTimeout(() => location.reload(), 600);
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg"><Database className="h-5 w-5" />Backup & Export</CardTitle>
          <CardDescription>Download a JSON snapshot of your business data.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={handleExport} disabled={exporting} className="w-full">
            {exporting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Exporting...</> : <><Download className="h-4 w-4 mr-2" />Export All Data</>}
          </Button>
          <div className="flex items-center justify-between pt-2 border-t">
            <div>
              <Label>Auto Backup Reminders</Label>
              <p className="text-xs text-muted-foreground">Prompt monthly to back up.</p>
            </div>
            <Switch checked={settings.autoBackup} onCheckedChange={v => update({ autoBackup: v })} />
          </div>
        </CardContent>
      </Card>

      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-destructive"><AlertTriangle className="h-5 w-5" />Danger Zone</CardTitle>
          <CardDescription>Destructive local actions.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={handleClearLocal} className="w-full">
            <Upload className="h-4 w-4 mr-2 rotate-180" />Clear Local Cache & Reload
          </Button>
          <p className="text-xs text-muted-foreground mt-2">Removes saved settings and preferences from this browser. Your account data is safe.</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default DataSection;
