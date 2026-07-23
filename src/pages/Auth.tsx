import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { LogIn, KeyRound, MailCheck, Phone } from "lucide-react";
import { supabase, anonSupabase } from "@/integrations/supabase/client";

type Mode = "login" | "forgot";

const Auth = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("login");
  const [loginType, setLoginType] = useState<"employee" | "admin">("employee");

  // Employee fields
  const [employeeId, setEmployeeId] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  // Admin fields
  const [adminEmail, setAdminEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);

  // If a session already exists, route immediately.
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

  // ===== EMPLOYEE LOGIN (directly against the employees table) =====
  const handleEmployeeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setLoginError(null);

    try {
      if (!phone.trim()) {
        setLoginError("Phone number is required.");
        setLoading(false);
        return;
      }

      // Normalize phone for comparison (digits only).
      const normalizedPhone = phone.replace(/\D/g, "");

      let query = anonSupabase
        .from("employees")
        .select("id, name, department, position, employee_id, phone, status, company_id");

      if (employeeId.trim()) {
        // Match by employee code (allow partial codes too).
        query = query.ilike("employee_id", `%${employeeId.trim()}%`);
      } else if (fullName.trim()) {
        // Substring match so "Thapelo" finds "Thapelo Moeketsi".
        query = query.ilike("name", `%${fullName.trim()}%`);
      } else {
        setLoginError("Enter your Employee ID or Full Name.");
        setLoading(false);
        return;
      }

      const { data, error } = await query.limit(50);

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

      const matched = matches[0];

      if (matched.status && matched.status !== "active") {
        setLoginError("This account is not active. Contact your administrator.");
        setLoading(false);
        return;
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

  // ===== ADMIN LOGIN (Supabase Auth, email/password) =====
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

      // Check if user has a role
      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .in("role", ["super_admin", "admin", "manager"])
        .maybeSingle();

      if (!roleData) {
        // If no role, check if this is the global owner email
        if (adminEmail.toLowerCase() === "ndabanattyhlojeng@gmail.com") {
          // Bootstrap global owner profile and role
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

      toast.success("Welcome Admin!");
      window.location.href = "/dashboard";
    } catch (error: any) {
      setLoginError(error.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  // ===== PASSWORD RESET (admin only) =====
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
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Employee Biz Hub</CardTitle>
          <CardDescription>
            {mode === "login"
              ? loginType === "admin"
                ? "Sign in as Administrator"
                : "Employee sign in"
              : "Reset your password"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {mode === "forgot" && resetSentTo && (
            <Alert className="mb-4 border-green-500/50 text-green-700 dark:text-green-400 [&>svg]:text-green-600">
              <MailCheck className="h-4 w-4" />
              <AlertTitle>Reset email sent</AlertTitle>
              <AlertDescription>
                We sent a password reset link to <strong>{resetSentTo}</strong>.
              </AlertDescription>
            </Alert>
          )}

          {/* Tabs: Employee / Admin */}
          {mode === "login" && (
            <div className="grid grid-cols-2 gap-2 mb-6">
              <Button
                type="button"
                variant={loginType === "employee" ? "default" : "outline"}
                onClick={() => { setLoginType("employee"); setLoginError(null); }}
              >
                Employee
              </Button>
              <Button
                type="button"
                variant={loginType === "admin" ? "default" : "outline"}
                onClick={() => { setLoginType("admin"); setLoginError(null); }}
              >
                Administrator
              </Button>
            </div>
          )}

          {mode === "login" && loginType === "employee" && (
            <form onSubmit={handleEmployeeLogin} className="space-y-4">
              <div className="space-y-2">
                <Label>Employee ID</Label>
                <Input
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  placeholder="e.g. EMP-1234"
                />
              </div>
              <div className="text-center text-xs text-muted-foreground">— or —</div>
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. John Doe"
                />
              </div>
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    className="pl-9"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+266 5XXX XXXX"
                    required
                  />
                </div>
              </div>
              {loginError && <p className="text-sm text-red-500">{loginError}</p>}
              <Button type="submit" className="w-full" disabled={loading}>
                <LogIn className="h-4 w-4 mr-2" />
                {loading ? "Signing in..." : "Sign In"}
              </Button>
              <p className="text-xs text-center text-muted-foreground">
                Sign in with your Employee ID + Phone, or Full Name + Phone.
              </p>
            </form>
          )}

          {mode === "login" && loginType === "admin" && (
            <>
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin@company.com"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Password</Label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                </div>
                {loginError && <p className="text-sm text-red-500">{loginError}</p>}
                <Button type="submit" className="w-full" disabled={loading}>
                  <LogIn className="h-4 w-4 mr-2" />
                  {loading ? "Signing in..." : "Sign In"}
                </Button>
              </form>

              <div className="mt-4 text-center">
                <button
                  type="button"
                  className="text-muted-foreground hover:text-foreground underline text-sm"
                  onClick={() => setMode("forgot")}
                >
                  Forgot password?
                </button>
              </div>
            </>
          )}

          {mode === "forgot" && !resetSentTo && (
            <>
              <form onSubmit={handlePasswordReset} className="space-y-4">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin@company.com"
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  <KeyRound className="h-4 w-4 mr-2" />
                  {loading ? "Sending..." : "Send Reset Link"}
                </Button>
              </form>
          <div className="mt-4 text-center">
            <p className="text-sm text-muted-foreground">
              Don't have an account?{" "}
              <button
                type="button"
                className="text-primary hover:underline font-medium"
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
  );
};

export default Auth;
