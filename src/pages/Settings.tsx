import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Globe, Building2, Bell, Shield, Palette, Receipt, LogOut, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import ProfileCard from "@/components/settings/ProfileCard";
import VipSettingsCard from "@/components/settings/VipSettingsCard";

const languages = [
  { code: 'en', name: 'English' },
  { code: 'ar', name: 'العربية (Arabic)' },
  { code: 'es', name: 'Español (Spanish)' },
  { code: 'fr', name: 'Français (French)' },
  { code: 'hi', name: 'हिन्दी (Hindi)' },
  { code: 'zh', name: '中文 (Chinese)' },
  { code: 'pt', name: 'Português (Portuguese)' },
  { code: 'ru', name: 'Русский (Russian)' },
  { code: 'de', name: 'Deutsch (German)' },
  { code: 'ja', name: '日本語 (Japanese)' },
  { code: 'st', name: 'Sesotho' },
  { code: 'zu', name: 'isiZulu' },
  { code: 'sw', name: 'Kiswahili (Swahili)' },
  { code: 'am', name: 'አማርኛ (Amharic)' },
  { code: 'ha', name: 'Hausa' },
  { code: 'yo', name: 'Yorùbá' },
  { code: 'ig', name: 'Igbo' },
];

const currencies = [
  { code: 'USD', name: 'US Dollar ($)' },
  { code: 'EUR', name: 'Euro (€)' },
  { code: 'GBP', name: 'British Pound (£)' },
  { code: 'AED', name: 'UAE Dirham (د.إ)' },
  { code: 'SAR', name: 'Saudi Riyal (﷼)' },
  { code: 'INR', name: 'Indian Rupee (₹)' },
  { code: 'LSL', name: 'Lesotho Maloti (LSL)' },
  { code: 'ZAR', name: 'South African Rand (R)' },
  { code: 'NGN', name: 'Nigerian Naira (₦)' },
  { code: 'KES', name: 'Kenyan Shilling (KSh)' },
  { code: 'GHS', name: 'Ghanaian Cedi (GH₵)' },
  { code: 'ETB', name: 'Ethiopian Birr (Br)' },
  { code: 'TZS', name: 'Tanzanian Shilling (TSh)' },
  { code: 'UGX', name: 'Ugandan Shilling (USh)' },
  { code: 'RWF', name: 'Rwandan Franc (FRw)' },
  { code: 'MWK', name: 'Malawian Kwacha (MK)' },
  { code: 'ZMW', name: 'Zambian Kwacha (ZK)' },
  { code: 'BWP', name: 'Botswana Pula (P)' },
  { code: 'NAD', name: 'Namibian Dollar (N$)' },
  { code: 'MZN', name: 'Mozambican Metical (MT)' },
  { code: 'MAD', name: 'Moroccan Dirham (MAD)' },
  { code: 'EGP', name: 'Egyptian Pound (E£)' },
  { code: 'XOF', name: 'West African CFA (CFA)' },
  { code: 'XAF', name: 'Central African CFA (FCFA)' },
  { code: 'AOA', name: 'Angolan Kwanza (Kz)' },
  { code: 'CDF', name: 'Congolese Franc (FC)' },
  { code: 'SZL', name: 'Eswatini Lilangeni (E)' },
  { code: 'MUR', name: 'Mauritian Rupee (₨)' },
  { code: 'SCR', name: 'Seychellois Rupee (₨)' },
  { code: 'GMD', name: 'Gambian Dalasi (D)' },
  { code: 'SLL', name: 'Sierra Leonean Leone (Le)' },
  { code: 'LRD', name: 'Liberian Dollar (L$)' },
  { code: 'DJF', name: 'Djiboutian Franc (Fdj)' },
  { code: 'SDG', name: 'Sudanese Pound (SDG)' },
  { code: 'SOS', name: 'Somali Shilling (Sh)' },
  { code: 'TND', name: 'Tunisian Dinar (DT)' },
  { code: 'DZD', name: 'Algerian Dinar (DA)' },
  { code: 'LYD', name: 'Libyan Dinar (LD)' },
];

const SettingsPage = () => {
  const [language, setLanguage] = useState('en');
  const [currency, setCurrency] = useState('LSL');
  const [companyName, setCompanyName] = useState('My Company');
  const [companyEmail, setCompanyEmail] = useState('info@company.com');
  const [companyPhone, setCompanyPhone] = useState('+266 0000 0000');
  const [taxRate, setTaxRate] = useState('15');
  const [emailNotif, setEmailNotif] = useState(true);
  const [docExpiry, setDocExpiry] = useState(true);
  const [leaveNotif, setLeaveNotif] = useState(true);
  const [payrollNotif, setPayrollNotif] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [receiptHeader, setReceiptHeader] = useState('Thank you for your purchase!');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out successfully");
  };

  const handleUpdatePassword = async () => {
    if (!newPassword) {
      toast.error("Please enter a new password");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      toast.success("Password updated successfully");
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      toast.error(err.message || "Failed to update password");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground">Configure your system preferences.</p>
        </div>
        <Button variant="destructive" onClick={handleSignOut}>
          <LogOut className="h-4 w-4 mr-2" />Sign Out
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Profile Card - spans full width */}
        <ProfileCard />

        {/* Language & Region */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg"><Globe className="h-5 w-5" />Language & Region</CardTitle>
            <CardDescription>Display language and currency preferences.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Display Language</Label>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {languages.map(l => <SelectItem key={l.code} value={l.code}>{l.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Currency</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {currencies.map(c => <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Company Profile */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg"><Building2 className="h-5 w-5" />Company Profile</CardTitle>
            <CardDescription>Your organization details.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2"><Label>Company Name</Label><Input value={companyName} onChange={e => setCompanyName(e.target.value)} /></div>
            <div className="space-y-2"><Label>Email</Label><Input type="email" value={companyEmail} onChange={e => setCompanyEmail(e.target.value)} /></div>
            <div className="space-y-2"><Label>Phone</Label><Input value={companyPhone} onChange={e => setCompanyPhone(e.target.value)} /></div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg"><Bell className="h-5 w-5" />Notifications</CardTitle>
            <CardDescription>Control what alerts you receive.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div><Label>Email Notifications</Label><p className="text-xs text-muted-foreground">Receive email alerts</p></div>
              <Switch checked={emailNotif} onCheckedChange={setEmailNotif} />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div><Label>Document Expiry Alerts</Label><p className="text-xs text-muted-foreground">Alerts before documents expire</p></div>
              <Switch checked={docExpiry} onCheckedChange={setDocExpiry} />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div><Label>Leave Request Alerts</Label><p className="text-xs text-muted-foreground">Notify on new leave requests</p></div>
              <Switch checked={leaveNotif} onCheckedChange={setLeaveNotif} />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div><Label>Payroll Notifications</Label><p className="text-xs text-muted-foreground">Alerts for payroll processing</p></div>
              <Switch checked={payrollNotif} onCheckedChange={setPayrollNotif} />
            </div>
          </CardContent>
        </Card>

        {/* POS & Tax */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg"><Receipt className="h-5 w-5" />POS & Tax</CardTitle>
            <CardDescription>Point of sale and tax configuration.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Tax Rate (%)</Label>
              <Input type="number" value={taxRate} onChange={e => setTaxRate(e.target.value)} />
              <p className="text-xs text-muted-foreground">Applied to all POS transactions.</p>
            </div>
            <div className="space-y-2">
              <Label>Receipt Footer Message</Label>
              <Input value={receiptHeader} onChange={e => setReceiptHeader(e.target.value)} />
            </div>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg"><Palette className="h-5 w-5" />Appearance</CardTitle>
            <CardDescription>Theme and display settings.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div><Label>Dark Mode</Label><p className="text-xs text-muted-foreground">Switch to dark theme</p></div>
              <Switch checked={darkMode} onCheckedChange={setDarkMode} />
            </div>
          </CardContent>
        </Card>

        {/* Security */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg"><Shield className="h-5 w-5" />Security</CardTitle>
            <CardDescription>Account and access settings.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2"><Label>Current Password</Label><Input type="password" placeholder="••••••••" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} /></div>
            <div className="space-y-2"><Label>New Password</Label><Input type="password" placeholder="••••••••" value={newPassword} onChange={e => setNewPassword(e.target.value)} /></div>
            <div className="space-y-2"><Label>Confirm New Password</Label><Input type="password" placeholder="••••••••" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} /></div>
            <Button variant="outline" className="w-full" onClick={handleUpdatePassword}>Update Password</Button>
          </CardContent>
        </Card>

        {/* VIP Loyalty & POS Config */}
        <VipSettingsCard />
      </div>
    </div>
  );
};

export default SettingsPage;
