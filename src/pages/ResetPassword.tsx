import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { toast } from "sonner";
import { CheckCircle2, AlertCircle, Loader2, KeyRound } from "lucide-react";

type Status = "verifying" | "valid" | "invalid";

const ResetPassword = () => {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<Status>("verifying");
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    // Detect error in URL hash (e.g. expired link)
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

    // If nothing arrives within 4s, treat as invalid link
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
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl flex items-center gap-2">
            <KeyRound className="h-6 w-6" /> Reset your password
          </CardTitle>
          <CardDescription>
            {status === "verifying" && "Verifying your reset link..."}
            {status === "valid" && "Link verified. Choose a new password."}
            {status === "invalid" && "We couldn't verify your reset link."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {status === "verifying" && (
            <Alert>
              <Loader2 className="h-4 w-4 animate-spin" />
              <AlertTitle>Checking link</AlertTitle>
              <AlertDescription>Please wait while we validate your recovery token.</AlertDescription>
            </Alert>
          )}

          {status === "valid" && (
            <Alert className="border-green-500/50 text-green-700 dark:text-green-400 [&>svg]:text-green-600">
              <CheckCircle2 className="h-4 w-4" />
              <AlertTitle>Token valid</AlertTitle>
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>New Password</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required minLength={6} disabled={status !== "valid"} />
            </div>
            <div className="space-y-2">
              <Label>Confirm Password</Label>
              <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="••••••••" required minLength={6} disabled={status !== "valid"} />
            </div>
            <Button type="submit" className="w-full" disabled={loading || status !== "valid"}>
              {loading ? "Updating..." : "Update Password"}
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
  );
};

export default ResetPassword;
