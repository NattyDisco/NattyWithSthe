import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { Plus, AlertTriangle, CheckCircle, XCircle, Upload, Download, Trash2 } from "lucide-react";
import { toast } from "sonner";

const docTypes = ["License", "Visa", "Insurance", "Contract", "Permit", "Certificate", "Other"];

const getExpiryStatus = (expiryDate: string) => {
  const now = new Date();
  const expiry = new Date(expiryDate);
  const daysLeft = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return { label: 'Expired', style: 'bg-destructive/15 text-destructive border-destructive/30', icon: XCircle, urgent: true };
  if (daysLeft <= 10) return { label: `${daysLeft}d left ⚠️`, style: 'bg-destructive/15 text-destructive border-destructive/30', icon: AlertTriangle, urgent: true };
  if (daysLeft <= 30) return { label: `${daysLeft}d left`, style: 'bg-warning/15 text-warning border-warning/30', icon: AlertTriangle, urgent: false };
  return { label: 'Valid', style: 'bg-success/15 text-success border-success/30', icon: CheckCircle, urgent: false };
};

interface DocRecord {
  id: string;
  name: string;
  type: string;
  registered_date: string;
  expiry_date: string;
  file_url: string | null;
  user_id: string;
  created_at: string;
}

const Documents = () => {
  const [docs, setDocs] = useState<DocRecord[]>([]);
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({ name: '', type: '', registered_date: '', expiry_date: '' });
  const [file, setFile] = useState<File | null>(null);

  const fetchDocs = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('documents').select('*').eq('user_id', user.id).order('expiry_date', { ascending: true });
    if (data) setDocs(data);
  };

  useEffect(() => { fetchDocs(); }, []);

  const addDoc = async () => {
    if (!form.name || !form.type || !form.registered_date || !form.expiry_date) {
      toast.warning("Fill all fields"); return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setUploading(true);
    let file_url: string | null = null;

    if (file) {
      const filePath = `${user.id}/${Date.now()}-${file.name}`;
      const { error: uploadError } = await supabase.storage.from('documents').upload(filePath, file);
      if (uploadError) {
        toast.error("File upload failed");
        setUploading(false);
        return;
      }
      const { data: urlData } = supabase.storage.from('documents').getPublicUrl(filePath);
      file_url = urlData.publicUrl;
    }

    const { error } = await supabase.from('documents').insert({
      name: form.name,
      type: form.type,
      registered_date: form.registered_date,
      expiry_date: form.expiry_date,
      file_url,
      user_id: user.id,
    });
    setUploading(false);

    if (error) { toast.error("Failed to add document"); return; }
    toast.success("Document added");
    setForm({ name: '', type: '', registered_date: '', expiry_date: '' });
    setFile(null);
    setOpen(false);
    fetchDocs();
  };

  const deleteDoc = async (id: string) => {
    const { error } = await supabase.from('documents').delete().eq('id', id);
    if (error) { toast.error("Failed to delete"); return; }
    toast.success("Document deleted");
    fetchDocs();
  };

  const urgentDocs = docs.filter(d => getExpiryStatus(d.expiry_date).urgent);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Document Management</h1>
          <p className="text-muted-foreground">Track documents, uploads, and expiry dates. Alerts sent 10 days before expiry.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />Add Document</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Add Document</DialogTitle></DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-1">
                <Label>Document Name</Label>
                <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Trade License" />
              </div>
              <div className="space-y-1">
                <Label>Type</Label>
                <Select value={form.type} onValueChange={v => setForm(p => ({ ...p, type: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    {docTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Registered Date</Label>
                  <Input type="date" value={form.registered_date} onChange={e => setForm(p => ({ ...p, registered_date: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label>Expiry Date</Label>
                  <Input type="date" value={form.expiry_date} onChange={e => setForm(p => ({ ...p, expiry_date: e.target.value }))} />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Upload File (optional)</Label>
                <Input type="file" onChange={e => setFile(e.target.files?.[0] || null)} />
              </div>
            </div>
            <Button onClick={addDoc} disabled={uploading} className="w-full">
              {uploading ? "Uploading..." : "Add Document"}
            </Button>
          </DialogContent>
        </Dialog>
      </div>

      {urgentDocs.length > 0 && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <span className="font-semibold text-destructive">Expiry Alerts</span>
            </div>
            <ul className="space-y-1">
              {urgentDocs.map(doc => (
                <li key={doc.id} className="text-sm">
                  <span className="font-medium">{doc.name}</span> ({doc.type}) — Expires: {doc.expiry_date}
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground mt-2">Alerts are sent to ndabanattyhlojeng@gmail.com</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Document</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead>Expiry</TableHead>
                <TableHead>File</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {docs.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No documents yet</TableCell></TableRow>
              )}
              {docs.map(doc => {
                const status = getExpiryStatus(doc.expiry_date);
                return (
                  <TableRow key={doc.id}>
                    <TableCell className="font-medium">{doc.name}</TableCell>
                    <TableCell><Badge variant="secondary">{doc.type}</Badge></TableCell>
                    <TableCell>{doc.registered_date}</TableCell>
                    <TableCell>{doc.expiry_date}</TableCell>
                    <TableCell>
                      {doc.file_url ? (
                        <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
                          <Button size="sm" variant="ghost"><Download className="h-4 w-4" /></Button>
                        </a>
                      ) : <span className="text-muted-foreground text-xs">No file</span>}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={status.style}>
                        <status.icon className="h-3 w-3 mr-1" />{status.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteDoc(doc.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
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
