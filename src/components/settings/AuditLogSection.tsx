import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useUserRole } from "@/hooks/useUserRole";
import { ScrollText } from "lucide-react";

interface AuditRow {
  id: string;
  user_email: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  created_at: string;
}

const AuditLogSection = () => {
  const { isAdmin, loading: roleLoading } = useUserRole();
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (roleLoading || !isAdmin) { setLoading(false); return; }
    (async () => {
      const { data } = await supabase
        .from("audit_logs" as any)
        .select("id,user_email,action,entity,entity_id,created_at")
        .order("created_at", { ascending: false })
        .limit(200);
      setRows((data ?? []) as unknown as AuditRow[]);
      setLoading(false);
    })();
  }, [isAdmin, roleLoading]);

  if (!roleLoading && !isAdmin) {
    return (
      <Card>
        <CardHeader><CardTitle>Audit Log</CardTitle></CardHeader>
        <CardContent><p className="text-muted-foreground">You need admin privileges to view audit logs.</p></CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><ScrollText className="h-5 w-5" />Audit Log</CardTitle>
        <CardDescription>Recent system activity (latest 200 events).</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow><TableHead>When</TableHead><TableHead>User</TableHead><TableHead>Action</TableHead><TableHead>Entity</TableHead><TableHead>ID</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="text-xs">{new Date(r.created_at).toLocaleString()}</TableCell>
                <TableCell className="text-xs">{r.user_email || "—"}</TableCell>
                <TableCell><Badge variant="outline">{r.action}</Badge></TableCell>
                <TableCell>{r.entity}</TableCell>
                <TableCell className="text-xs text-muted-foreground truncate max-w-[200px]">{r.entity_id || "—"}</TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && !loading && (
              <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-6">No activity recorded yet.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default AuditLogSection;
