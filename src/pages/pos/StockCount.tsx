import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initialProducts, Product } from "@/data/mockData";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  ClipboardCheck, AlertTriangle, CheckCircle, Search, Save, RotateCcw, ArrowLeft,
} from "lucide-react";

const CUR = "M";

interface CountEntry {
  productId: string;
  productName: string;
  sku: string;
  systemStock: number;
  countedStock: number | null;
  variance: number;
  status: "pending" | "counted" | "variance";
}

interface CountSession {
  id: string;
  date: string;
  entries: CountEntry[];
  status: "in_progress" | "completed";
  totalVariance: number;
  totalValue: number;
}

const StockCount = () => {
  const navigate = useNavigate();
  const [products] = useState<Product[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [sessions, setSessions] = useState<CountSession[]>([]);
  const [activeSession, setActiveSession] = useState<CountSession | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const startNewCount = () => {
    const entries: CountEntry[] = products.map((p) => ({
      productId: p.id,
      productName: p.name,
      sku: p.sku,
      systemStock: p.stock,
      countedStock: null,
      variance: 0,
      status: "pending",
    }));
    const session: CountSession = {
      id: `CNT-${String(Date.now()).slice(-6)}`,
      date: new Date().toLocaleString(),
      entries,
      status: "in_progress",
      totalVariance: 0,
      totalValue: 0,
    };
    setActiveSession(session);
  };

  const updateCount = (productId: string, value: string) => {
    if (!activeSession) return;
    const counted = value === "" ? null : parseInt(value);
    setActiveSession({
      ...activeSession,
      entries: activeSession.entries.map((e) => {
        if (e.productId !== productId) return e;
        const variance = counted !== null ? counted - e.systemStock : 0;
        return {
          ...e,
          countedStock: counted,
          variance,
          status: counted === null ? "pending" : variance !== 0 ? "variance" : "counted",
        };
      }),
    });
  };

  const finalizeCount = () => {
    if (!activeSession) return;
    const totalVariance = activeSession.entries.reduce((s, e) => s + Math.abs(e.variance), 0);
    const totalValue = activeSession.entries.reduce((s, e) => {
      const prod = products.find((p) => p.id === e.productId);
      return s + Math.abs(e.variance) * (prod?.price || 0);
    }, 0);
    const finalized: CountSession = {
      ...activeSession,
      status: "completed",
      totalVariance,
      totalValue,
    };
    setSessions((prev) => [finalized, ...prev]);
    setActiveSession(null);
  };

  const filteredEntries = activeSession?.entries.filter(
    (e) =>
      e.productName.toLowerCase().includes(search.toLowerCase()) ||
      e.sku.toLowerCase().includes(search.toLowerCase())
  ) || [];

  const countedCount = activeSession?.entries.filter((e) => e.countedStock !== null).length || 0;
  const totalCount = activeSession?.entries.length || 0;
  const varianceCount = activeSession?.entries.filter((e) => e.status === "variance").length || 0;

  const getStatusBadge = (status: string) => {
    if (status === "counted") return <Badge variant="outline" className="text-green-600 border-green-300"><CheckCircle className="h-3 w-3 mr-1" />Matched</Badge>;
    if (status === "variance") return <Badge variant="destructive"><AlertTriangle className="h-3 w-3 mr-1" />Variance</Badge>;
    return <Badge variant="secondary">Pending</Badge>;
  };

  return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Stock Counting</h1>
            <p className="text-muted-foreground">Physical inventory count and variance tracking.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/pos")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            {!activeSession && (
            <Button onClick={startNewCount}>
              <ClipboardCheck className="h-4 w-4 mr-1" /> Start New Count
            </Button>
          )}
          <Button variant="outline" onClick={() => setHistoryOpen(true)}>
            Past Counts ({sessions.length})
          </Button>
        </div>
      </div>

      {!activeSession ? (
        <Card>
          <CardContent className="py-16 text-center">
            <ClipboardCheck className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Active Count</h2>
            <p className="text-muted-foreground mb-4">Start a new stock count session to reconcile your physical inventory with the system.</p>
            <Button onClick={startNewCount}>
              <ClipboardCheck className="h-4 w-4 mr-1" /> Start New Count
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Progress Cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground">Progress</p>
                <p className="text-2xl font-bold">{countedCount} / {totalCount}</p>
                <div className="w-full bg-muted rounded-full h-2 mt-2">
                  <div
                    className="bg-primary rounded-full h-2 transition-all"
                    style={{ width: `${totalCount > 0 ? (countedCount / totalCount) * 100 : 0}%` }}
                  />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground">Variances Found</p>
                <p className="text-2xl font-bold text-destructive">{varianceCount}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground">Session</p>
                <p className="text-sm font-semibold">{activeSession.id}</p>
                <p className="text-xs text-muted-foreground">{activeSession.date}</p>
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Button variant="outline" onClick={() => setActiveSession(null)}>
              <RotateCcw className="h-4 w-4 mr-1" /> Cancel
            </Button>
            <Button onClick={finalizeCount} disabled={countedCount === 0}>
              <Save className="h-4 w-4 mr-1" /> Finalize Count
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="text-right">System Stock</TableHead>
                    <TableHead className="text-right">Counted</TableHead>
                    <TableHead className="text-right">Variance</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEntries.map((e) => (
                    <TableRow key={e.productId} className={e.status === "variance" ? "bg-destructive/5" : ""}>
                      <TableCell className="font-medium">{e.productName}</TableCell>
                      <TableCell className="text-muted-foreground">{e.sku}</TableCell>
                      <TableCell className="text-right">{e.systemStock}</TableCell>
                      <TableCell className="text-right">
                        <Input
                          type="number"
                          min="0"
                          className="w-20 text-right ml-auto"
                          value={e.countedStock ?? ""}
                          onChange={(ev) => updateCount(e.productId, ev.target.value)}
                          placeholder="—"
                        />
                      </TableCell>
                      <TableCell className={`text-right font-semibold ${e.variance > 0 ? "text-green-600" : e.variance < 0 ? "text-destructive" : ""}`}>
                        {e.countedStock !== null ? (e.variance > 0 ? `+${e.variance}` : e.variance) : "—"}
                      </TableCell>
                      <TableCell>{getStatusBadge(e.status)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}

      {/* Past Counts Dialog */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Past Stock Counts</DialogTitle>
            <DialogDescription>History of completed count sessions.</DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto min-h-0">
            {sessions.length === 0 ? (
            <p className="text-center text-muted-foreground py-6">No completed counts yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Session ID</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Products</TableHead>
                  <TableHead className="text-right">Total Variance</TableHead>
                  <TableHead className="text-right">Variance Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono">{s.id}</TableCell>
                    <TableCell className="text-sm">{s.date}</TableCell>
                    <TableCell className="text-right">{s.entries.length}</TableCell>
                    <TableCell className="text-right font-semibold">{s.totalVariance} units</TableCell>
                    <TableCell className="text-right">{CUR} {s.totalValue.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
             </Table>
             </div>
            )}
             </div>
             <DialogFooter>
               <Button variant="outline" onClick={() => setHistoryOpen(false)} className="h-10">Close</Button>
              </DialogFooter>
           </DialogContent>
        </Dialog>
     </div>
   );
 };

 export default StockCount;
