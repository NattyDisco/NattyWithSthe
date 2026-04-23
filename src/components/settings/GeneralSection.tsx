import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Globe } from "lucide-react";
import { useSystemSettings } from "@/context/SystemSettingsContext";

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
  { code: 'LSL', name: 'Lesotho Maloti (M)' },
  { code: 'USD', name: 'US Dollar ($)' },
  { code: 'EUR', name: 'Euro (€)' },
  { code: 'GBP', name: 'British Pound (£)' },
  { code: 'ZAR', name: 'South African Rand (R)' },
  { code: 'AED', name: 'UAE Dirham (د.إ)' },
  { code: 'SAR', name: 'Saudi Riyal (﷼)' },
  { code: 'INR', name: 'Indian Rupee (₹)' },
  { code: 'NGN', name: 'Nigerian Naira (₦)' },
  { code: 'KES', name: 'Kenyan Shilling (KSh)' },
  { code: 'GHS', name: 'Ghanaian Cedi (GH₵)' },
  { code: 'ETB', name: 'Ethiopian Birr (Br)' },
  { code: 'TZS', name: 'Tanzanian Shilling (TSh)' },
  { code: 'UGX', name: 'Ugandan Shilling (USh)' },
  { code: 'BWP', name: 'Botswana Pula (P)' },
  { code: 'NAD', name: 'Namibian Dollar (N$)' },
  { code: 'EGP', name: 'Egyptian Pound (E£)' },
  { code: 'MAD', name: 'Moroccan Dirham (MAD)' },
  { code: 'XOF', name: 'West African CFA (CFA)' },
  { code: 'XAF', name: 'Central African CFA (FCFA)' },
];

const GeneralSection = () => {
  const { settings, update, formatCurrency } = useSystemSettings();
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg"><Globe className="h-5 w-5" />Language & Region</CardTitle>
          <CardDescription>Display language and currency preferences.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Display Language</Label>
            <Select value={settings.language} onValueChange={v => update({ language: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {languages.map(l => <SelectItem key={l.code} value={l.code}>{l.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Currency</Label>
            <Select value={settings.currencyCode} onValueChange={v => update({ currencyCode: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {currencies.map(c => <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">Preview: {formatCurrency(1234.5)}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Working Hours</CardTitle>
          <CardDescription>Default schedule for attendance and payroll.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Week Starts On</Label>
            <Select value={String(settings.workWeekStart)} onValueChange={v => update({ workWeekStart: Number(v) })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"].map((d, i) => (
                  <SelectItem key={i} value={String(i)}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Day Start</Label>
              <Input type="time" value={settings.workDayStart} onChange={e => update({ workDayStart: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Day End</Label>
              <Input type="time" value={settings.workDayEnd} onChange={e => update({ workDayEnd: e.target.value })} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle className="text-lg">Company Profile</CardTitle>
          <CardDescription>Used on receipts, payslips and reports.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2"><Label>Company Name</Label><Input value={settings.companyName} onChange={e => update({ companyName: e.target.value })} /></div>
          <div className="space-y-2"><Label>Email</Label><Input type="email" value={settings.companyEmail} onChange={e => update({ companyEmail: e.target.value })} /></div>
          <div className="space-y-2"><Label>Phone</Label><Input value={settings.companyPhone} onChange={e => update({ companyPhone: e.target.value })} /></div>
          <div className="space-y-2"><Label>Address</Label><Input value={settings.companyAddress} onChange={e => update({ companyAddress: e.target.value })} /></div>
        </CardContent>
      </Card>
    </div>
  );
};

export default GeneralSection;
