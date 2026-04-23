import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Palette } from "lucide-react";
import { useSystemSettings } from "@/context/SystemSettingsContext";

const AppearanceSection = () => {
  const { settings, update } = useSystemSettings();
  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg"><Palette className="h-5 w-5" />Appearance</CardTitle>
        <CardDescription>Theme and display density.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Theme</Label>
          <Select value={settings.theme} onValueChange={(v: any) => update({ theme: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="light">Light</SelectItem>
              <SelectItem value="dark">Dark</SelectItem>
              <SelectItem value="system">Follow system</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <Label>Compact density</Label>
            <p className="text-xs text-muted-foreground">Reduce padding in tables and cards.</p>
          </div>
          <Switch
            checked={settings.density === "compact"}
            onCheckedChange={v => update({ density: v ? "compact" : "comfortable" })}
          />
        </div>
      </CardContent>
    </Card>
  );
};

export default AppearanceSection;
