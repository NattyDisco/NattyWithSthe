import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/employee/PageHeader";
import { SectionCard } from "@/components/employee/StatCard";
import { useEmployeeSession } from "@/hooks/useEmployeeSession";
import { fetchEmployeeById, updateEmployeeSelfService, type EmployeeProfile } from "@/lib/employeeApi";
import { UserCircle, Phone, Mail, Lock, Camera, Save, Building2, Briefcase, Hash, CalendarDays, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PageBackground } from "@/components/PageBackground";

function LockedField({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-muted/30 px-3 py-2.5">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Icon className="h-3.5 w-3.5" /> {label}
        <Lock className="h-3 w-3 ml-auto" />
      </div>
      <p className="text-sm font-medium mt-0.5 truncate">{value || "—"}</p>
    </div>
  );
}

export default function EmployeeProfile() {
  const { session } = useEmployeeSession();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<EmployeeProfile | null>(null);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [photo, setPhoto] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session?.id || !session?.company_id) return;
    (async () => {
      setLoading(true);
      try {
        const p = await fetchEmployeeById(session.id, session.company_id);
        setProfile(p);
        setPhone(p?.phone || "");
        setEmail(p?.email || "");
        setPhoto(p?.photo_url || "");
      } catch (e) {
        console.error(e);
        toast.error("Failed to load profile");
      } finally {
        setLoading(false);
      }
    })();
  }, [session?.id, session?.company_id]);

  const save = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      await updateEmployeeSelfService(profile.id, session!.company_id!, { phone, email, photo_url: photo || null });
      toast.success("Profile updated");
      setProfile((p) => (p ? { ...p, phone, email, photo_url: photo || null } : p));
    } catch (e: any) {
      toast.error(e?.message || "Failed to update");
    } finally {
      setSaving(false);
    }
  };

  if (!session) return null;

  return (
    <PageBackground variant="employee-profile">
      <div className="space-y-6">
        <PageHeader title="My Profile" subtitle="Update your photo and contact details. Sensitive fields are locked." icon={UserCircle} actions={
            <Button variant="outline" size="sm" onClick={() => navigate("/employee/dashboard")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          } />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {}
          <SectionCard title="Profile" icon={UserCircle} className="lg:col-span-1">
            <div className="flex flex-col items-center text-center">
              <Avatar className="h-24 w-24">
                {photo && <AvatarImage src={photo} />}
                <AvatarFallback className="text-2xl bg-primary/15 text-primary">
                  {(profile?.name || session.name).charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <h2 className="mt-3 text-lg font-bold">{profile?.name || session.name}</h2>
              <p className="text-sm text-muted-foreground">{session.position} · {session.department}</p>
              <span className="mt-2 inline-flex items-center rounded-full bg-success/15 text-success text-xs px-2.5 py-0.5 font-medium">
                {profile?.status || "Active"}
              </span>
            </div>
          </SectionCard>

          {}
          <div className="lg:col-span-2 space-y-6">
            <SectionCard title="Personal Information" icon={UserCircle}>
              {loading ? (
                <p className="text-sm text-muted-foreground">Loading...</p>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <Label className="flex items-center gap-1.5"><Camera className="h-3.5 w-3.5" /> Profile Photo URL</Label>
                    <Input placeholder="https://... (optional)" value={photo} onChange={(e) => setPhoto(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> Phone Number</Label>
                    <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+266 ..." />
                  </div>
                  <div className="space-y-1">
                    <Label className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> Email (optional)</Label>
                    <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
                  </div>
                  <Button onClick={save} disabled={saving} className="gap-1.5"><Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Changes"}</Button>
                </div>
              )}
            </SectionCard>

            <SectionCard title="Employment Details (read-only)" icon={Lock}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <LockedField icon={Hash} label="Employee ID" value={session.employee_id || "—"} />
                <LockedField icon={Building2} label="Department" value={session.department} />
                <LockedField icon={Briefcase} label="Position" value={session.position} />
                <LockedField icon={CalendarDays} label="Join Date" value={profile?.joinDate || "—"} />
                <LockedField icon={Building2} label="Branch" value="—" />
                <LockedField icon={UserCircle} label="Role" value="Employee" />
              </div>
              <p className="text-[11px] text-muted-foreground mt-3 flex items-center gap-1.5">
                <Lock className="h-3 w-3" /> Salary, department, branch, employee ID and role are managed by your administrator.
              </p>
            </SectionCard>
          </div>
        </div>
      </div>
    </PageBackground>
  );
}
