import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { FileText, AlertTriangle, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { format, differenceInCalendarDays } from "date-fns";
import { useEmployees } from "@/context/EmployeeContext";

interface Doc {
  id: string;
  name: string;
  type: string;
  expiry_date: string;
  registered_date: string;
}

const COLORS = ["hsl(var(--success))", "hsl(var(--warning))", "hsl(var(--destructive))"];

const getStatus = (expiryDate: string) => {
  const days = differenceInCalendarDays(new Date(expiryDate), new Date());
  if (days < 0) return { label: "Expired", color: "text-destructive", urgent: true };
  if (days <= 30) return { label: `${days}d left`, color: "text-warning", urgent: true };
  return { label: "Valid", color: "text-success", urgent: false };
};

const DocumentReports = () => {
  const { companyId } = useEmployees();
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from('documents').select('id, name, type, expiry_date, registered_date').eq('company_id', companyId || '');
      if (data) setDocs(data);
      setLoading(false);
    };
    fetch();
  }, [companyId]);

  const valid = docs.filter(d => differenceInCalendarDays(new Date(d.expiry_date), new Date()) > 30).length;
  const expiring = docs.filter(d => { const days = differenceInCalendarDays(new Date(d.expiry_date), new Date()); return days >= 0 && days <= 30; }).length;
  const expired = docs.filter(d => differenceInCalendarDays(new Date(d.expiry_date), new Date()) < 0).length;

  const pieData = [
    { name: "Valid", value: valid },
    { name: "Expiring Soon", value: expiring },
    { name: "Expired", value: expired },
  ].filter(d => d.value > 0);

  const typeData = Object.entries(docs.reduce((acc, d) => { acc[d.type] = (acc[d.type] || 0) + 1; return acc; }, {} as Record<string, number>))
    .map(([name, value]) => ({ name, value }));

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Total Documents", value: docs.length, icon: FileText, color: "text-foreground" },
          { label: "Valid", value: valid, icon: CheckCircle, color: "text-success" },
          { label: "Expiring Soon", value: expiring, icon: AlertTriangle, color: "text-warning" },
          { label: "Expired", value: expired, icon: XCircle, color: "text-destructive" },
        ].map(s => (
          <Card key={s.label}>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm text-muted-foreground">{s.label}</CardTitle>
              <s.icon className={cn("h-5 w-5", s.color)} />
            </CardHeader>
            <CardContent>
              <div className={cn("text-2xl font-bold", s.color)}>{s.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {pieData.length > 0 && (
          <Card>
            <CardHeader><CardTitle>Document Status</CardTitle></CardHeader>
            <CardContent className="flex justify-center">
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                    {pieData.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {typeData.length > 0 && (
          <Card>
            <CardHeader><CardTitle>Documents by Type</CardTitle></CardHeader>
            <CardContent className="flex justify-center">
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={typeData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                    {typeData.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {docs.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Document Details</CardTitle></CardHeader>
          <CardContent>
            <div className="rounded-md border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Registered</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {docs.map(d => {
                    const status = getStatus(d.expiry_date);
                    return (
                      <TableRow key={d.id}>
                        <TableCell className="font-medium">{d.name}</TableCell>
                        <TableCell>{d.type}</TableCell>
                        <TableCell>{format(new Date(d.registered_date), "dd MMM yyyy")}</TableCell>
                        <TableCell>{format(new Date(d.expiry_date), "dd MMM yyyy")}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn(status.color, status.urgent ? "border-current/30" : "border-success/30")}>
                            {status.label}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {docs.length === 0 && (
        <Card><CardContent className="py-8 text-center text-muted-foreground">No documents found.</CardContent></Card>
      )}
    </div>
  );
};

export default DocumentReports;
