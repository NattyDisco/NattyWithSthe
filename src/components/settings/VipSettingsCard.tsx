import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Crown, Plus, Trash2, Phone, Star, AlertCircle } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useVipCustomers, useCreateVip, useDeleteVip } from "@/hooks/useVipCustomers";
import { getPosSettings, savePosSettings } from "@/lib/posSettings";
import { useSystemSettings } from "@/context/SystemSettingsContext";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/sonner";

const VipSettingsCard = () => {
  const { data: vips = [], isLoading } = useVipCustomers();
  const createVip = useCreateVip();
  const deleteVip = useDeleteVip();
  const { formatCurrency } = useSystemSettings();

  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const [expiryDays, setExpiryDays] = useState(30);
  const [pointsRate, setPointsRate] = useState(1);

  useEffect(() => {
    const s = getPosSettings();
    setExpiryDays(s.expiryWarningDays);
    setPointsRate(s.pointsPerCurrency);
  }, []);

  const handleAdd = () => {
    if (!phone.trim() || !name.trim()) {
      toast.error("Phone and name are required");
      return;
    }
    createVip.mutate(
      { phone, name, email },
      {
        onSuccess: () => {
          setPhone("");
          setName("");
          setEmail("");
        },
      }
    );
  };

  const handleSavePosConfig = () => {
    savePosSettings({ expiryWarningDays: expiryDays, pointsPerCurrency: pointsRate });
    toast.success("POS settings saved");
  };

  return (
    <Card className="md:col-span-2 border-l-4 border-l-accent">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Crown className="h-5 w-5 text-accent" />
          VIP Loyalty & POS Configuration
        </CardTitle>
        <CardDescription>
          Manage VIP customers, points earning rate, and stock expiry warnings.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* POS Configuration */}
        <div className="grid gap-4 sm:grid-cols-3 p-4 rounded-lg bg-muted/30">
          <div className="space-y-1.5">
            <Label className="text-xs flex items-center gap-1">
              <Star className="h-3 w-3" /> Points per M1 spent
            </Label>
            <Input
              type="number"
              min="0"
              step="0.1"
              value={pointsRate}
              onChange={(e) => setPointsRate(parseFloat(e.target.value) || 0)}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs flex items-center gap-1">
              <AlertCircle className="h-3 w-3" /> Expiry warning (days)
            </Label>
            <Input
              type="number"
              min="1"
              value={expiryDays}
              onChange={(e) => setExpiryDays(parseInt(e.target.value) || 30)}
            />
          </div>
          <div className="flex items-end">
            <Button onClick={handleSavePosConfig} className="w-full">
              Save Config
            </Button>
          </div>
        </div>

        <Separator />

        {/* Register VIP form */}
        <div>
          <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Plus className="h-4 w-4" /> Register New VIP Customer
          </h4>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="space-y-1.5 sm:col-span-1">
              <Label className="text-xs">Phone *</Label>
              <Input
                placeholder="+266..."
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-1">
              <Label className="text-xs">Name *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-1">
              <Label className="text-xs">Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="flex items-end">
              <Button onClick={handleAdd} disabled={createVip.isPending} className="w-full">
                <Plus className="h-4 w-4 mr-1" /> Add
              </Button>
            </div>
          </div>
        </div>

        {/* VIP list */}
        <div>
          <h4 className="text-sm font-semibold mb-2">
            Registered VIPs <Badge variant="secondary" className="ml-1">{vips.length}</Badge>
          </h4>
          <div className="rounded-md border max-h-[280px] overflow-y-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-card">
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead><Phone className="h-3 w-3 inline mr-1" />Phone</TableHead>
                  <TableHead className="text-right">Points</TableHead>
                  <TableHead className="text-right">Total Spent</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && (
                  <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-6">Loading...</TableCell></TableRow>
                )}
                {!isLoading && vips.length === 0 && (
                  <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-6">No VIPs registered yet.</TableCell></TableRow>
                )}
                {vips.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-medium">{v.name}</TableCell>
                    <TableCell className="font-mono text-xs">{v.phone}</TableCell>
                    <TableCell className="text-right">
                      <Badge className="bg-accent text-accent-foreground">
                        <Star className="h-3 w-3 mr-1" />{v.points}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{formatCurrency(v.total_spent)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() => deleteVip.mutate(v.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default VipSettingsCard;
