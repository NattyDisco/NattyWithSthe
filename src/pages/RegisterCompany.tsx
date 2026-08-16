import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Building2, UserPlus, Loader2, ShieldCheck } from "lucide-react";
import { PageBackground } from "@/components/PageBackground";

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

      const { data: companyId, error: companyError } = await supabase
        .from("companies")
        .insert({
          company_name: companyName,
          trading_name: tradingName || null,
          registration_number: registrationNumber,
          tax_number: taxNumber || null,
          business_type: businessType || null,
          industry: industry || null,
          country,
          city,
          physical_address: physicalAddress || null,
          postal_address: postalAddress || null,
          phone: phone || null,
          email: email || null,
          website: website || null,
          logo_url: logoUrl || null,
          currency,
          timezone,
          subscription_plan: subscriptionPlan,
          max_employees: 50,
          status: "pending_approval",
        })
        .select("id")
        .single();

      if (companyError) throw new Error(`Failed to register company: ${companyError.message}`);
      if (!companyId?.id) throw new Error("Company creation failed");

      const { error: pendingError } = await supabase
        .from("pending_company_admins")
        .insert({
          company_id: companyId.id,
          email: adminEmail,
          password_hash: password,
          display_name: adminName,
          phone: adminPhone || null,
          job_title: adminJobTitle,
        });

      if (pendingError) throw new Error(`Failed to register company: ${pendingError.message}`);

      toast.success("Company registration submitted! Your application is pending approval. You will be able to log in once the global owner approves your company.");
      navigate("/auth");
    } catch (error: any) {
      console.error("Registration error:", error);
      toast.error(error.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageBackground variant="auth">
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/20 rounded-full blur-3xl animate-float" />
          <div className="absolute top-1/3 -left-20 w-60 h-60 bg-accent/20 rounded-full blur-3xl animate-float" style={{ animationDelay: "2s" }} />
          <div className="absolute bottom-20 right-1/4 w-40 h-40 bg-info/20 rounded-full blur-3xl animate-float" style={{ animationDelay: "4s" }} />
        </div>

        <Card className="w-full max-w-3xl glass-strong animate-enter relative z-10 max-h-[90vh] overflow-y-auto">
          <CardHeader className="text-center space-y-3 pb-2">
            <div className="mx-auto mb-2 h-14 w-14 rounded-2xl bg-gradient-to-br from-primary to-accent text-white flex items-center justify-center shadow-lg animate-pulse-soft">
              <Building2 className="h-7 w-7" />
            </div>
            <CardTitle className="text-3xl font-bold tracking-tight">Register Your Company</CardTitle>
            <CardDescription className="text-base">
              Create your company workspace and get started.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-8">
              {}
              <div className="space-y-5">
                <h3 className="text-lg font-bold border-b pb-3 flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" />
                  Company Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { label: "Company Name *", value: companyName, set: setCompanyName, placeholder: "Acme Corp" },
                    { label: "Trading Name (optional)", value: tradingName, set: setTradingName, placeholder: "Acme" },
                    { label: "Registration Number *", value: registrationNumber, set: setRegistrationNumber, placeholder: "REG-12345" },
                    { label: "Tax Number (optional)", value: taxNumber, set: setTaxNumber, placeholder: "TAX-12345" },
                  ].map((field) => (
                    <div key={field.label} className="space-y-1.5">
                      <Label className="text-sm font-medium">{field.label}</Label>
                      <Input value={field.value} onChange={(e) => field.set(e.target.value)} placeholder={field.placeholder} required={field.label.includes("*")} />
                    </div>
                  ))}
                  {[
                    { label: "Business Type", value: businessType, set: setBusinessType, options: BUSINESS_TYPES },
                    { label: "Industry", value: industry, set: setIndustry, options: INDUSTRIES },
                    { label: "Country", value: country, set: setCountry, options: COUNTRIES },
                    { label: "City", value: city, set: setCity, placeholder: "Maseru" },
                  ].map((field) => (
                    <div key={field.label} className="space-y-1.5">
                      <Label className="text-sm font-medium">{field.label}</Label>
                      {field.options ? (
                        <select className="w-full rounded-xl border-2 border-input bg-background px-4 py-2.5 text-sm focus:border-primary/50 focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-all" value={field.value} onChange={(e) => field.set(e.target.value)}>
                          <option value="">Select {field.label.toLowerCase()}</option>
                          {field.options.map((opt: string) => <option key={opt} value={opt}>{opt}</option>)}
                        </select>
                      ) : (
                        <Input value={field.value} onChange={(e) => field.set(e.target.value)} placeholder={field.placeholder} />
                      )}
                    </div>
                  ))}
                  {[
                    { label: "Phone Number", value: phone, set: setPhone, placeholder: "+266 1234 5678" },
                    { label: "Email Address", value: email, set: setEmail, type: "email", placeholder: "info@company.com" },
                    { label: "Website (optional)", value: website, set: setWebsite, placeholder: "https://company.com" },
                    { label: "Company Logo URL (optional)", value: logoUrl, set: setLogoUrl, placeholder: "https://..." },
                  ].map((field) => (
                    <div key={field.label} className="space-y-1.5">
                      <Label className="text-sm font-medium">{field.label}</Label>
                      <Input type={field.type || "text"} value={field.value} onChange={(e) => field.set(e.target.value)} placeholder={field.placeholder} />
                    </div>
                  ))}
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Currency</Label>
                    <select className="w-full rounded-xl border-2 border-input bg-background px-4 py-2.5 text-sm focus:border-primary/50 focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-all" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                      {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.symbol} - {c.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Timezone</Label>
                    <select className="w-full rounded-xl border-2 border-input bg-background px-4 py-2.5 text-sm focus:border-primary/50 focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-all" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                      <option value="Africa/Maseru">Africa/Maseru (GMT+2)</option>
                      <option value="Africa/Johannesburg">Africa/Johannesburg (GMT+2)</option>
                      <option value="UTC">UTC</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Subscription Plan</Label>
                    <select className="w-full rounded-xl border-2 border-input bg-background px-4 py-2.5 text-sm focus:border-primary/50 focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-all" value={subscriptionPlan} onChange={(e) => setSubscriptionPlan(e.target.value)}>
                      {PLANS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <Label className="text-sm font-medium">Physical Address</Label>
                    <Input value={physicalAddress} onChange={(e) => setPhysicalAddress(e.target.value)} />
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <Label className="text-sm font-medium">Postal Address</Label>
                    <Input value={postalAddress} onChange={(e) => setPostalAddress(e.target.value)} />
                  </div>
                </div>
              </div>

              {}
              <div className="space-y-5">
                <h3 className="text-lg font-bold border-b pb-3 flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  Super Administrator
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { label: "Full Name *", value: adminName, set: setAdminName, placeholder: "John Doe" },
                    { label: "Email Address *", value: adminEmail, set: setAdminEmail, type: "email", placeholder: "admin@company.com" },
                    { label: "Phone Number", value: adminPhone, set: setAdminPhone, placeholder: "+266 1234 5678" },
                    { label: "Job Title", value: adminJobTitle, set: setAdminJobTitle, placeholder: "Super Administrator" },
                  ].map((field) => (
                    <div key={field.label} className="space-y-1.5">
                      <Label className="text-sm font-medium">{field.label}</Label>
                      <Input type={field.type || "text"} value={field.value} onChange={(e) => field.set(e.target.value)} placeholder={field.placeholder} required={field.label.includes("*")} />
                    </div>
                  ))}
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Password *</Label>
                    <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">Confirm Password *</Label>
                    <Input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                  </div>
                </div>
              </div>

              <Button type="submit" className="w-full h-12 text-base" disabled={loading}>
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Registering...
                  </span>
                ) : (
                  <><UserPlus className="h-5 w-5 mr-2" /> Register Company</>
                )}
              </Button>
              <p className="text-xs text-center text-muted-foreground">
                By registering, you agree to our Terms of Service and Privacy Policy.
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </PageBackground>
  );
}
