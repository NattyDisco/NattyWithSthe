import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initialDocuments, DocumentRecord } from "@/data/mockData";
import { Plus, AlertTriangle, CheckCircle, XCircle } from "lucide-react";

const getExpiryStatus = (expiryDate: string) => {
  const now = new Date();
  const expiry = new Date(expiryDate);
  const daysLeft = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return { label: 'Expired', style: 'bg-destructive/15 text-destructive border-destructive/30', icon: XCircle };
  if (daysLeft <= 30) return { label: `${daysLeft}d left`, style: 'bg-warning/15 text-warning border-warning/30', icon: AlertTriangle };
  return { label: 'Valid', style: 'bg-success/15 text-success border-success/30', icon: CheckCircle };
};

const Documents = () => {
  const [docs, setDocs] = useState<DocumentRecord[]>(initialDocuments);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', registeredDate: '', expiryDate: '', type: '' });

  const addDoc = () => {
    if (!form.name) return;
    setDocs(prev => [...prev, { ...form, id: Date.now().toString() }]);
    setForm({ name: '', registeredDate: '', expiryDate: '', type: '' });
    setOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Documents</h1>
          <p className="text-muted-foreground">Track document registrations and expiry dates.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />Add Document</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Document</DialogTitle></DialogHeader>
            <div className="grid gap-3 py-4">
              <div className="space-y-1"><Label>Document Name</Label><Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} /></div>
              <div className="space-y-1"><Label>Type</Label><Input value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label>Registered Date</Label><Input type="date" value={form.registeredDate} onChange={e => setForm(p => ({ ...p, registeredDate: e.target.value }))} /></div>
                <div className="space-y-1"><Label>Expiry Date</Label><Input type="date" value={form.expiryDate} onChange={e => setForm(p => ({ ...p, expiryDate: e.target.value }))} /></div>
              </div>
            </div>
            <Button onClick={addDoc} className="w-full">Add Document</Button>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Document</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead>Expiry</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {docs.map(doc => {
                const status = getExpiryStatus(doc.expiryDate);
                return (
                  <TableRow key={doc.id}>
                    <TableCell className="font-medium">{doc.name}</TableCell>
                    <TableCell>{doc.type}</TableCell>
                    <TableCell>{doc.registeredDate}</TableCell>
                    <TableCell>{doc.expiryDate}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={status.style}>
                        <status.icon className="h-3 w-3 mr-1" />{status.label}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default Documents;
