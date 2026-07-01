import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { LogIn, UserPlus, KeyRound, MailCheck } from "lucide-react";

type Mode = "login" | "signup" | "forgot";

const Auth = () => {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) toast.error(error.message);
        else toast.success("Signed in successfully!");
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { data: { name }, emailRedirectTo: window.location.origin },
        });
        if (error) toast.error(error.message);
        else toast.success("Account created! You can sign in now.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) toast.error(error.message);
        else {
          toast.success("Password reset link sent.");
          setResetSentTo(email);
        }
      }
    } finally { setLoading(false); }
  };

  const titles = {
    login: { title: "Welcome Back", desc: "Sign in to your HR Management System" },
    signup: { title: "Create Account", desc: "Sign up for a new account" },
    forgot: { title: "Reset Password", desc: "We'll email you a reset link" },
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">{titles[mode].title}</CardTitle>
          <CardDescription>{titles[mode].desc}</CardDescription>
        </CardHeader>
        <CardContent>
          {mode === "forgot" && resetSentTo && (
            <Alert className="mb-4 border-green-500/50 text-green-700 dark:text-green-400 [&>svg]:text-green-600">
              <MailCheck className="h-4 w-4" />
              <AlertTitle>Reset email sent</AlertTitle>
              <AlertDescription>
                We sent a password reset link to <strong>{resetSentTo}</strong>. Check your inbox (and spam folder) and click the link to set a new password. The link expires in 1 hour.
              </AlertDescription>
            </Alert>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="John Doe" required />
              </div>
            )}
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" required />
            </div>
            {mode !== "forgot" && (
              <div className="space-y-2">
                <Label>Password</Label>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required minLength={6} />
              </div>
            )}
            <Button type="submit" className="w-full" disabled={loading}>
              {mode === "login" ? <LogIn className="h-4 w-4 mr-2" /> : mode === "signup" ? <UserPlus className="h-4 w-4 mr-2" /> : <KeyRound className="h-4 w-4 mr-2" />}
              {loading ? "Please wait..." : mode === "login" ? "Sign In" : mode === "signup" ? "Sign Up" : "Send Reset Link"}
            </Button>
          </form>
          <div className="mt-4 text-center space-y-2 text-sm">
            {mode === "login" && (
              <>
                <button type="button" className="block w-full text-muted-foreground hover:text-foreground underline" onClick={() => setMode("forgot")}>
                  Forgot password?
                </button>
                <button type="button" className="block w-full text-muted-foreground hover:text-foreground underline" onClick={() => setMode("signup")}>
                  Don't have an account? Sign up
                </button>
              </>
            )}
            {mode === "signup" && (
              <button type="button" className="text-muted-foreground hover:text-foreground underline" onClick={() => setMode("login")}>
                Already have an account? Sign in
              </button>
            )}
            {mode === "forgot" && (
              <button type="button" className="text-muted-foreground hover:text-foreground underline" onClick={() => setMode("login")}>
                Back to sign in
              </button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
