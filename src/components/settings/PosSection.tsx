import { useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Receipt, Image as ImageIcon, Loader2 } from "lucide-react";
import { useSystemSettings } from "@/context/SystemSettingsContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import VipSettingsCard from "@/components/settings/VipSettingsCard";

const PosSection = () => {
  const { settings, update } = useSystemSettings();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Image only"); return; }
    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not signed in");
      const path = `${user.id}/receipt-logo-${Date.now()}.${file.name.split(".").pop()}`;
      const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (error) throw error;
      const { data: { publicUrl } } = supabase.storage.from("avatars").getPublicUrl(path);
      update({ receiptLogoUrl: publicUrl });
      toast.success("Receipt logo updated");
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    } finally { setUploading(false); }
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg"><Receipt className="h-5 w-5" />POS & Tax</CardTitle>
          <CardDescription>Point of sale and tax configuration.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Tax Rate (%)</Label>
            <Input type="number" min={0} max={100} value={settings.taxRate}
              onChange={e => update({ taxRate: Number(e.target.value) || 0 })} />
            <p className="text-xs text-muted-foreground">Applied to all POS transactions.</p>
          </div>
          <div className="space-y-2">
            <Label>Receipt Footer</Label>
            <Input value={settings.receiptFooter} onChange={e => update({ receiptFooter: e.target.value })} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg"><ImageIcon className="h-5 w-5" />Receipt Logo</CardTitle>
          <CardDescription>Shown on printed receipts and payslips.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 rounded border bg-muted/30 flex items-center justify-center overflow-hidden">
              {settings.receiptLogoUrl ? (
                <img src={settings.receiptLogoUrl} alt="Logo" className="h-full w-full object-contain" />
              ) : (
                <ImageIcon className="h-6 w-6 text-muted-foreground" />
              )}
            </div>
            <div className="space-x-2">
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleLogo} />
              <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={uploading}>
                {uploading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Uploading...</> : "Upload Logo"}
              </Button>
              {settings.receiptLogoUrl && (
                <Button variant="ghost" onClick={() => update({ receiptLogoUrl: "" })}>Remove</Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="md:col-span-2">
        <VipSettingsCard />
      </div>
    </div>
  );
};

export default PosSection;
