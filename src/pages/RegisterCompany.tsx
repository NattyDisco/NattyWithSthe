import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Building2, UserPlus, Loader2 } from "lucide-react";

const BUSINESS_TYPES = ["LLC", "Corporation", "Sole Proprietorship", "Partnership", "Non-Profit", "Government", "Other"];
const INDUSTRIES = ["Technology", "Healthcare", "Finance", "Education", "Retail", "Manufacturing", "Construction", "Hospitality", "Agriculture", "Mining", "Other"];
const PLANS = [
  { value: "trial", label: "Trial (14 days)", max: 10 },
  { value: "basic", label: "Basic (up to 50 employees)", max: 50 },
  { value: "professional", label: "Professional (up to 200 employees)", max: 200 },
  { value: "enterprise", label: "Enterprise (unlimited)", max: 9999 },
];
const COUNTRIES = ["Lesotho", "South Africa", "Botswana", "Namibia", "Zimbabwe", "Zambia", "Eswatini", "Other"];
const CURRENCIES = [
  { code: "LSL", symbol: "M", name: "Lesotho Loti" },
  { code: "ZAR", symbol: "R", name: "South African Rand" },
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
];

export default function RegisterCompany() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  // Company fields
  const [companyName, setCompanyName] = useState("");
  const [tradingName, setTradingName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [taxNumber, setTaxNumber] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [industry, setIndustry] = useState("");
  const [country, setCountry] = useState("Lesotho");
  const [city, setCity] = useState("");
  const [physicalAddress, setPhysicalAddress] = useState("");
  const [postalAddress, setPostalAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [currency, setCurrency] = useState("LSL");
  const [timezone, setTimezone] = useState("Africa/Maseru");
  const [subscriptionPlan, setSubscriptionPlan] = useState("trial");

  // Admin fields
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPhone, setAdminPhone] = useState("");
  const [adminJobTitle, setAdminJobTitle] = useState("Super Administrator");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!companyName || !registrationNumber || !adminName || !adminEmail || !password) {
        toast.error("Please fill in all required fields.");
        setLoading(false);
        return;
      }

      if (password !== confirmPassword) {
        toast.error("Passwords do not match.");
        setLoading(false);
        return;
      }

      if (password.length < 6) {
        toast.error("Password must be at least 6 characters.");
        setLoading(false);
        return;
      }

      // Step 1: Create the admin user in Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: adminEmail,
        password,
        options: {
          data: { name: adminName },
          emailRedirectTo: window.location.origin,
        },
      });

      if (authError) throw new Error(`Failed to create account: ${authError.message}`);
      if (!authData.user) throw new Error("User creation failed");

      // Step 2: Register the company and link the admin
      const { data: companyId, error: companyError } = await supabase.rpc("register_company", {
        p_company_name: companyName,
        p_registration_number: registrationNumber,
        p_admin_email: adminEmail,
        p_admin_name: adminName,
        p_admin_password: password,
        p_admin_phone: adminPhone,
        p_admin_job_title: adminJobTitle,
        p_country: country,
        p_city: city,
        p_currency: currency,
        p_timezone: timezone,
        p_subscription_plan: subscriptionPlan,
      });

      if (companyError) throw new Error(`Failed to register company: ${companyError.message}`);

      toast.success("Company registered successfully! Please check your email to verify your account.");
      navigate("/auth");
    } catch (error: any) {
      console.error("Registration error:", error);
      toast.error(error.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-3xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Building2 className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl font-bold">Register Your Company</CardTitle>
          <CardDescription>
            Create your company workspace and get started with Natty Attendance.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Company Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">Company Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Company Name *</Label>
                  <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label>Trading Name (optional)</Label>
                  <Input value={tradingName} onChange={(e) => setTradingName(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Registration Number *</Label>
                  <Input value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label>Tax Number (optional)</Label>
                  <Input value={taxNumber} onChange={(e) => setTaxNumber(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Business Type</Label>
                  <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={businessType} onChange={(e) => setBusinessType(e.target.value)}>
                    <option value="">Select type</option>
                    {BUSINESS_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Industry</Label>
                  <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={industry} onChange={(e) => setIndustry(e.target.value)}>
                    <option value="">Select industry</option>
                    {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Country</Label>
                  <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={country} onChange={(e) => setCountry(e.target.value)}>
                    {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>City</Label>
                  <Input value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Phone Number</Label>
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Email Address</Label>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Website (optional)</Label>
                  <Input value={website} onChange={(e) => setWebsite(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Company Logo URL (optional)</Label>
                  <Input value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Currency</Label>
                  <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                    {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.symbol} - {c.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Timezone</Label>
                  <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                    <option value="Africa/Maseru">Africa/Maseru (GMT+2)</option>
                    <option value="Africa/Johannesburg">Africa/Johannesburg (GMT+2)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Subscription Plan</Label>
                  <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={subscriptionPlan} onChange={(e) => setSubscriptionPlan(e.target.value)}>
                    {PLANS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Physical Address</Label>
                  <Input value={physicalAddress} onChange={(e) => setPhysicalAddress(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Postal Address</Label>
                  <Input value={postalAddress} onChange={(e) => setPostalAddress(e.target.value)} />
                </div>
              </div>
            </div>

            {/* Super Administrator */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">Super Administrator</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Full Name *</Label>
                  <Input value={adminName} onChange={(e) => setAdminName(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label>Email Address *</Label>
                  <Input type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label>Phone Number</Label>
                  <Input value={adminPhone} onChange={(e) => setAdminPhone(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Job Title</Label>
                  <Input value={adminJobTitle} onChange={(e) => setAdminJobTitle(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Password *</Label>
                  <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
                </div>
                <div className="space-y-1">
                  <Label>Confirm Password *</Label>
                  <Input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                </div>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Registering...</> : <><UserPlus className="h-4 w-4 mr-2" /> Register Company</>}
            </Button>
            <p className="text-xs text-center text-muted-foreground">
              By registering, you agree to our Terms of Service and Privacy Policy.
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
