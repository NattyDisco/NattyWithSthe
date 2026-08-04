import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/employee/PageHeader";
import { SectionCard } from "@/components/employee/StatCard";
import { useEmployeeSession } from "@/hooks/useEmployeeSession";
import { fetchMyDocuments, type DocRow } from "@/lib/employeeApi";
import { FileText, Download, Search, AlertTriangle, CalendarClock, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageBackground } from "@/components/PageBackground";

const DOC_TYPES = ["License", "Visa", "Insurance", "Contract", "Permit", "Certificate", "Other"];

function expiryStatus(date: string) {
  if (!date) return { label: "No expiry", urgent: false, color: "#22c55e" };
  const days = Math.round((new Date(date).getTime() - Date.now()) / 86400000);
  if (days < 0) return { label: "Expired", urgent: true, color: "#ef4444" };
  if (days <= 30) return { label: `${days}d left`, urgent: true, color: "#f97316" };
  return { label: `${days}d left`, urgent: false, color: "#22c55e" };
}

export default function EmployeeDocuments() {
  const { session } = useEmployeeSession();
  const navigate = useNavigate();
  const [docs, setDocs] = useState<DocRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const data = await fetchMyDocuments(session?.company_id || "");
        if (active) setDocs(data);
      } catch (e) {
        console.error(e);
        toast.error("Failed to load documents");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [session?.company_id]);

  const filtered = useMemo(() => {
    return docs.filter((d) => {
      if (search && !d.name.toLowerCase().includes(search.toLowerCase()) && !d.type.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterType !== "all" && d.type !== filterType) return false;
      return true;
    });
  }, [docs, search, filterType]);

  const summary = useMemo(() => {
    let valid = 0, expiring = 0, expired = 0;
    docs.forEach((d) => {
      const s = expiryStatus(d.expiry_date);
      if (s.label === "Expired") expired++;
      else if (s.urgent) expiring++;
      else valid++;
    });
    return { total: docs.length, valid, expiring, expired };
  }, [docs]);

  if (!session) return null;

  return (
    <PageBackground variant="employee-documents">
      <div className="space-y-6">
        <PageHeader
          title="My Documents"
          subtitle="View and download documents assigned to you. Read-only access."
          icon={FileText}
          actions={
            <Button variant="outline" size="sm" onClick={() => navigate("/employee/dashboard")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          }
        />

        {}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MiniStat label="Total" value={summary.total} icon={FileText} color="#6366f1" />
          <MiniStat label="Valid" value={summary.valid} icon={CalendarClock} color="#22c55e" />
          <MiniStat label="Expiring" value={summary.expiring} icon={AlertTriangle} color="#f97316" />
          <MiniStat label="Expired" value={summary.expired} icon={AlertTriangle} color="#ef4444" />
        </div>

        <SectionCard
          title="Documents"
          icon={FileText}
          action={
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input className="pl-8 w-[160px]" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {DOC_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          }
        >
          {loading ? (
            <p className="text-sm text-muted-foreground py-4">Loading...</p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">No documents found.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {filtered.map((d) => {
                const s = expiryStatus(d.expiry_date);
                return (
                  <div key={d.id} className="rounded-xl border border-border/60 p-4 flex items-center gap-3 hover:shadow-md transition-all">
                    <div className="h-11 w-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{d.name}</p>
                      <p className="text-xs text-muted-foreground">{d.type}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[11px] text-muted-foreground">{s.label}</span>
                      </div>
                    </div>
                    {d.file_url ? (
                      <Button variant="outline" size="sm" className="gap-1.5" asChild>
                        <a href={d.file_url} target="_blank" rel="noreferrer" download>
                          <Download className="h-4 w-4" /> Get
                        </a>
                      </Button>
                    ) : (
                      <Badge variant="secondary">No file</Badge>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      </div>
    </PageBackground>
  );
}

const MiniStat = ({ label, value, icon: Icon, color }: { label: string; value: number; icon: any; color: string }) => (
  <div className="rounded-xl bg-card border border-border/60 p-4 flex items-center gap-3 shadow-sm hover:shadow-md transition-all">
    <div className="h-10 w-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${color}1a`, color }}>
      <Icon className="h-5 w-5" />
    </div>
    <div>
      <p className="text-xl font-bold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  </div>
);
