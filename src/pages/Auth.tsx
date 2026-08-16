import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { LogIn, KeyRound, MailCheck, Phone, Eye, EyeOff, Building2, ShieldCheck } from "lucide-react";
import { supabase, anonSupabase } from "@/integrations/supabase/client";
import { PageBackground } from "@/components/PageBackground";

type Mode = "login" | "forgot";

const Auth = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("login");
  const [loginType, setLoginType] = useState<"employee" | "admin">("employee");

  const [employeeId, setEmployeeId] = useState("");
  const [phone, setPhone] = useState("");

  const [adminEmail, setAdminEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        window.location.href = "/dashboard";
        return;
      }
      const empSession = sessionStorage.getItem("employee_session");
      if (empSession) {
        window.location.href = "/employee/dashboard";
      }
    };
    checkSession();
  }, []);

  const handleEmployeeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setLoginError(null);

    try {
      if (!employeeId.trim()) {
        setLoginError("Employee number is required.");
        setLoading(false);
        return;
      }
      if (!phone.trim()) {
        setLoginError("Phone number is required.");
        setLoading(false);
        return;
      }

      const normalizedPhone = phone.replace(/\D/g, "");

      const { data, error } = await anonSupabase
        .from("employees")
        .select("id, name, department, position, employee_id, phone, status, company_id")
        .eq("employee_id", employeeId.trim())
        .limit(10);

      if (error) {
        console.error("Employee lookup error:", error);
        setLoginError("Unable to verify employee details. Please try again.");
        setLoading(false);
        return;
      }

      const matches = (data || []).filter(emp => {
        const recordPhone = (emp.phone || "").replace(/\D/g, "");
        return recordPhone === normalizedPhone;
      });

      if (matches.length === 0) {
        setLoginError("No employee found with those details.");
        setLoading(false);
        return;
      }

      if (matches.length > 1) {
        setLoginError("Multiple employees matched these details. Please contact your administrator.");
        setLoading(false);
        return;
      }

      const matched = matches[0];

      if (matched.status && matched.status !== "active") {
        setLoginError("This account is not active. Contact your administrator.");
        setLoading(false);
        return;
      }

      if (matched.company_id) {
        const { data: company, error: companyError } = await anonSupabase
          .from("companies")
          .select("status")
          .eq("id", matched.company_id)
          .maybeSingle();

        if (companyError) {
          console.error("Company lookup error:", companyError);
        } else if (company && company.status !== "active") {
          setLoginError("Your company is not active. Please contact support.");
          setLoading(false);
          return;
        }
      }

      sessionStorage.setItem(
        "employee_session",
        JSON.stringify({
          id: matched.id,
          name: matched.name,
          department: matched.department,
          position: matched.position,
          employee_id: matched.employee_id,
          company_id: matched.company_id,
          role: "employee",
        })
      );

      toast.success(`Welcome, ${matched.name}!`);
      window.location.href = "/employee/dashboard";
    } catch (error: any) {
      console.error("Employee login error:", error);
      setLoginError(error.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setLoginError(null);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: adminEmail,
        password,
      });
      if (error) {
        setLoginError(error.message || "Login failed");
        setLoading(false);
        return;
      }

      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role, company_id")
        .eq("user_id", data.user.id)
        .in("role", ["super_admin", "admin", "manager"])
        .maybeSingle();

      if (!roleData) {
        if (adminEmail.toLowerCase() === "ndabanattyhlojeng@gmail.com") {
          const { error: bootstrapError } = await supabase.rpc("bootstrap_global_owner", {
            p_user_id: data.user.id,
            p_email: adminEmail,
            p_name: data.user.user_metadata?.name || "System Owner",
          });
          if (bootstrapError) {
            console.error("Failed to bootstrap global owner:", bootstrapError);
            await supabase.auth.signOut();
            const errMsg = bootstrapError.message || bootstrapError.details || bootstrapError.hint || "Please contact support.";
            setLoginError("Failed to initialize account: " + errMsg);
            setLoading(false);
            return;
          }
          toast.success("Welcome System Owner!");
          window.location.href = "/dashboard";
          return;
        }
        await supabase.auth.signOut();
        setLoginError("This account is not authorized to access the admin panel.");
        setLoading(false);
        return;
      }

      if (roleData.company_id) {
        const { data: company, error: companyError } = await supabase
          .from("companies")
          .select("status")
          .eq("id", roleData.company_id)
          .maybeSingle();

        if (companyError) {
          console.error("Company lookup error:", companyError);
        } else if (company && company.status !== "active") {
          await supabase.auth.signOut();
          setLoginError("Your company is not active. Please contact support.");
          setLoading(false);
          return;
        }
      }

      toast.success("Welcome Admin!");
      window.location.href = "/dashboard";
    } catch (error: any) {
      setLoginError(error.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(adminEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast.success("Password reset link sent.");
      setResetSentTo(adminEmail);
    } catch (error: any) {
      toast.error(error.message || "Failed to send reset link");
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageBackground variant="auth">
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
        {}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/20 rounded-full blur-3xl animate-float" />
          <div className="absolute top-1/3 -left-20 w-60 h-60 bg-accent/20 rounded-full blur-3xl animate-float" style={{ animationDelay: "2s" }} />
          <div className="absolute bottom-20 right-1/4 w-40 h-40 bg-info/20 rounded-full blur-3xl animate-float" style={{ animationDelay: "4s" }} />
        </div>

        <Card className="w-full max-w-md glass-strong animate-enter relative z-10">
          <CardHeader className="text-center space-y-3 pb-2">
            <div className="mx-auto mb-2 h-14 w-14 rounded-2xl bg-gradient-to-br from-primary to-accent text-white flex items-center justify-center shadow-lg animate-pulse-soft">
              <Building2 className="h-7 w-7" />
            </div>
            <CardTitle className="text-3xl font-bold tracking-tight">
              {mode === "login" ? "Welcome back" : "Reset Password"}
            </CardTitle>
            <CardDescription className="text-base">
              {mode === "login"
                ? loginType === "admin"
                  ? "Administrator sign in"
                  : "Employee sign in"
                : "Enter your email to receive a reset link"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {mode === "forgot" && resetSentTo && (
              <Alert className="mb-5 border-success/30 bg-success/10 text-success-foreground dark:text-success [&>svg]:text-success">
                <MailCheck className="h-4 w-4" />
                <AlertTitle className="font-semibold">Reset email sent</AlertTitle>
                <AlertDescription>
                  We sent a password reset link to <strong>{resetSentTo}</strong>.
                </AlertDescription>
              </Alert>
            )}

            {mode === "login" && (
              <div className="grid grid-cols-2 gap-3 mb-6 p-1.5 bg-muted/50 rounded-xl">
                <Button
                  type="button"
                  variant={loginType === "employee" ? "default" : "ghost"}
                  onClick={() => { setLoginType("employee"); setLoginError(null); }}
                  className="rounded-lg"
                >
                  <ShieldCheck className="h-4 w-4 mr-2" />
                  Employee
                </Button>
                <Button
                  type="button"
                  variant={loginType === "admin" ? "default" : "ghost"}
                  onClick={() => { setLoginType("admin"); setLoginError(null); }}
                  className="rounded-lg"
                >
                  <LogIn className="h-4 w-4 mr-2" />
                  Administrator
                </Button>
              </div>
            )}

            {mode === "login" && loginType === "employee" && (
              <form onSubmit={handleEmployeeLogin} className="space-y-5">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Employee Number</Label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      value={employeeId}
                      onChange={(e) => setEmployeeId(e.target.value)}
                      placeholder="e.g. 10234"
                      required
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Phone Number</Label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      className="pl-10"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+266 5XXX XXXX"
                      required
                    />
                  </div>
                </div>
                {loginError && (
                  <Alert variant="destructive" className="text-sm">
                    <AlertDescription>{loginError}</AlertDescription>
                  </Alert>
                )}
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      Signing in...
                    </span>
                  ) : (
                    <><LogIn className="h-4 w-4 mr-2" /> Sign In</>
                  )}
                </Button>
                <p className="text-xs text-center text-muted-foreground">
                  Sign in with your Employee Number + Phone.
                </p>
              </form>
            )}

            {mode === "login" && loginType === "admin" && (
              <>
                <form onSubmit={handleAdminLogin} className="space-y-5">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Email</Label>
                    <Input
                      type="email"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin@company.com"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Password</Label>
                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  {loginError && (
                    <Alert variant="destructive" className="text-sm">
                      <AlertDescription>{loginError}</AlertDescription>
                    </Alert>
                  )}
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        Signing in...
                      </span>
                    ) : (
                      <><LogIn className="h-4 w-4 mr-2" /> Sign In</>
                    )}
                  </Button>
                </form>

                <div className="mt-5 text-center space-y-2">
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground underline text-sm transition-colors"
                    onClick={() => { setMode("forgot"); setLoginError(null); }}
                  >
                    Forgot password?
                  </button>
                  <p className="text-sm text-muted-foreground">
                    Don't have an account?{" "}
                    <button
                      type="button"
                      className="text-primary hover:underline font-medium transition-colors"
                      onClick={() => navigate("/register-company")}
                    >
                      Register your company
                    </button>
                  </p>
                </div>
              </>
            )}

            {mode === "forgot" && !resetSentTo && (
              <>
                <form onSubmit={handlePasswordReset} className="space-y-5">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Email</Label>
                    <Input
                      type="email"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin@company.com"
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        Sending...
                      </span>
                    ) : (
                      <><KeyRound className="h-4 w-4 mr-2" /> Send Reset Link</>
                    )}
                  </Button>
                </form>
              <div className="mt-5 text-center">
                <p className="text-sm text-muted-foreground">
                  Don't have an account?{" "}
                  <button
                    type="button"
                    className="text-primary hover:underline font-medium transition-colors"
                    onClick={() => navigate("/register-company")}
                  >
                    Register your company
                  </button>
                </p>
              </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </PageBackground>
  );
};

export default Auth;
