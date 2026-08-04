import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { toast } from "sonner";
import { CheckCircle2, AlertCircle, Loader2, KeyRound, ArrowLeft } from "lucide-react";
import { PageBackground } from "@/components/PageBackground";

type Status = "verifying" | "valid" | "invalid";

const ResetPassword = () => {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<Status>("verifying");
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    const hash = window.location.hash.substring(1);
    const params = new URLSearchParams(hash);
    const hashError = params.get("error_description") || params.get("error");

    if (hashError) {
      setErrorMsg(decodeURIComponent(hashError.replace(/\+/g, " ")));
      setStatus("invalid");
      return;
    }

    let settled = false;
    const settle = (session: any) => {
      if (settled) return;
      if (session) {
        settled = true;
        setStatus("valid");
      }
    };

    supabase.auth.getSession().then(({ data }) => settle(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => settle(session));

    const timer = setTimeout(() => {
      if (!settled) {
        setErrorMsg("This reset link is invalid or has expired. Please request a new one.");
        setStatus("invalid");
      }
    }, 4000);

    return () => {
      sub.subscription.unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return toast.error("Password must be at least 6 characters");
    if (password !== confirm) return toast.error("Passwords do not match");
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Password updated. Please sign in with your new password.");
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  return (
    <PageBackground variant="auth">
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/20 rounded-full blur-3xl animate-float" />
          <div className="absolute top-1/3 -left-20 w-60 h-60 bg-accent/20 rounded-full blur-3xl animate-float" style={{ animationDelay: "2s" }} />
        </div>

        <Card className="w-full max-w-md glass-strong animate-enter relative z-10">
          <div className="flex justify-start mb-2">
            <Button variant="ghost" size="sm" onClick={() => navigate("/auth")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back to Login
            </Button>
          </div>
          <CardHeader className="text-center space-y-3 pb-2">
            <div className="mx-auto mb-2 h-14 w-14 rounded-2xl bg-gradient-to-br from-primary to-accent text-white flex items-center justify-center shadow-lg animate-pulse-soft">
              <KeyRound className="h-7 w-7" />
            </div>
            <CardTitle className="text-3xl font-bold tracking-tight">Reset your password</CardTitle>
            <CardDescription className="text-base">
              {status === "verifying" && "Verifying your reset link..."}
              {status === "valid" && "Link verified. Choose a new password."}
              {status === "invalid" && "We couldn't verify your reset link."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {status === "verifying" && (
              <Alert className="border-info/30 bg-info/10">
                <Loader2 className="h-4 w-4 animate-spin" />
                <AlertTitle className="font-semibold">Checking link</AlertTitle>
                <AlertDescription>Please wait while we validate your recovery token.</AlertDescription>
              </Alert>
            )}

            {status === "valid" && (
              <Alert className="border-success/30 bg-success/10 text-success-foreground dark:text-success [&>svg]:text-success">
                <CheckCircle2 className="h-4 w-4" />
                <AlertTitle className="font-semibold">Token valid</AlertTitle>
                <AlertDescription>You're authenticated to reset your password.</AlertDescription>
              </Alert>
            )}

            {status === "invalid" && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Invalid or expired link</AlertTitle>
                <AlertDescription>
                  {errorMsg || "Please request a new password reset email."}
                </AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label className="text-sm font-medium">New Password</Label>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required minLength={6} disabled={status !== "valid"} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Confirm Password</Label>
                <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="••••••••" required minLength={6} disabled={status !== "valid"} />
              </div>
              <Button type="submit" className="w-full h-11" disabled={loading || status !== "valid"}>
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Updating...
                  </span>
                ) : (
                  "Update Password"
                )}
              </Button>
              {status === "invalid" && (
                <Button type="button" variant="outline" className="w-full" onClick={() => (window.location.href = "/")}>
                  Back to sign in
                </Button>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </PageBackground>
  );
};

export default ResetPassword;
