import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { PageBackground } from "@/components/PageBackground";
import { Button } from "@/components/ui/button";
import { Home, ArrowLeft } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <PageBackground variant="notfound">
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center animate-enter-up">
          <div className="mb-6 inline-flex items-center justify-center h-24 w-24 rounded-3xl bg-gradient-to-br from-primary to-accent text-white shadow-2xl">
            <span className="text-4xl font-bold">404</span>
          </div>
          <h1 className="mb-2 text-4xl font-bold tracking-tight">Page not found</h1>
          <p className="mb-8 text-xl text-muted-foreground">Oops! The page you're looking for doesn't exist.</p>
          <div className="flex items-center justify-center gap-3">
            <Button variant="outline" size="lg" onClick={() => navigate(-1)} className="gap-2">
              <ArrowLeft className="h-4 w-4" /> Go Back
            </Button>
            <Button size="lg" onClick={() => window.location.href = "/"}>
              <Home className="h-4 w-4 mr-2" /> Return to Home
            </Button>
          </div>
        </div>
      </div>
    </PageBackground>
  );
};

export default NotFound;
