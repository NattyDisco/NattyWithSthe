import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useEmployees } from "@/context/EmployeeContext";
import { Plus, Search, AlertTriangle, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import DocumentSummary from "@/components/documents/DocumentSummary";
import DocumentTable, { DocRecord, getExpiryStatus } from "@/components/documents/DocumentTable";
import DocumentForm from "@/components/documents/DocumentForm";
import { PageBackground } from "@/components/PageBackground";

const docTypes = ["License", "Visa", "Insurance", "Contract", "Permit", "Certificate", "Other"];

const Documents = () => {
  const { companyId } = useEmployees();
  const navigate = useNavigate();
  const [docs, setDocs] = useState<DocRecord[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', type: '', registered_date: '', expiry_date: '', notes: '' });
  const [file, setFile] = useState<File | null>(null);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const fetchDocs = async () => {
    setLoading(true);
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      setLoading(false);
      return;
    }
    const { data, error } = await supabase.from('documents').select('*').eq('company_id', companyId || '').order('expiry_date', { ascending: true });
    if (error) {
      toast.error(error.message);
    } else if (data) {
      setDocs(data as DocRecord[]);
    }
    setLoading(false);
  };

  useEffect(() => { fetchDocs(); }, [companyId]);

  const filteredDocs = useMemo(() => {
    return docs.filter(d => {
      if (search && !d.name.toLowerCase().includes(search.toLowerCase()) && !d.type.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterType !== 'all' && d.type !== filterType) return false;
      if (filterStatus !== 'all') {
        const s = getExpiryStatus(d.expiry_date);
        if (filterStatus === 'expired' && s.label !== 'Expired') return false;
        if (filterStatus === 'expiring' && !s.urgent) return false;
        if (filterStatus === 'valid' && (s.urgent || s.label === 'Expired')) return false;
      }
      return true;
    });
  }, [docs, search, filterType, filterStatus]);

  const summary = useMemo(() => {
    let valid = 0, expiring = 0, expired = 0;
    docs.forEach(d => {
      const s = getExpiryStatus(d.expiry_date);
      if (s.label === 'Expired') expired++;
      else if (s.urgent) expiring++;
      else valid++;
    });
    return { total: docs.length, valid, expiring, expired };
  }, [docs]);

  const urgentDocs = docs.filter(d => getExpiryStatus(d.expiry_date).urgent);

  const resetForm = () => {
    setForm({ name: '', type: '', registered_date: '', expiry_date: '', notes: '' });
    setFile(null);
    setEditingId(null);
  };

  const handleOpenChange = (v: boolean) => {
    setOpen(v);
    if (!v) resetForm();
  };

  const handleEdit = (doc: DocRecord) => {
    setEditingId(doc.id);
    setForm({ name: doc.name, type: doc.type, registered_date: doc.registered_date, expiry_date: doc.expiry_date, notes: doc.notes || '' });
    setOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.name || !form.type || !form.registered_date || !form.expiry_date) {
      toast.warning("Fill all required fields"); return;
    }
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      toast.error("You must be signed in to manage documents.");
      return;
    }

    setUploading(true);
    let file_url: string | null = null;

    if (file) {
      const filePath = `${user.id}/${Date.now()}-${file.name}`;
      const { error: uploadError } = await supabase.storage.from('documents').upload(filePath, file);
      if (uploadError) { toast.error("File upload failed"); setUploading(false); return; }
      const { data: urlData } = supabase.storage.from('documents').getPublicUrl(filePath);
      file_url = urlData.publicUrl;
    }

    if (editingId) {
      const updateData: Record<string, unknown> = {
        name: form.name, type: form.type,
        registered_date: form.registered_date, expiry_date: form.expiry_date,
        notes: form.notes || null,
      };
      if (file_url) updateData.file_url = file_url;
      const { error } = await supabase.from('documents').update(updateData).eq('company_id', companyId || '').eq('id', editingId);
      setUploading(false);
      if (error) { toast.error("Failed to update"); return; }
      toast.success("Document updated");
    } else {
      const { error } = await supabase.from('documents').insert({
        company_id: companyId,
        name: form.name, type: form.type,
        registered_date: form.registered_date, expiry_date: form.expiry_date,
        file_url, user_id: user.id, notes: form.notes || null,
      });
      setUploading(false);
      if (error) { toast.error("Failed to add document"); return; }
      toast.success("Document added");
    }

    resetForm();
    setOpen(false);
    fetchDocs();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('documents').delete().eq('company_id', companyId || '').eq('id', id);
    if (error) { toast.error("Failed to delete"); return; }
    toast.success("Document deleted");
    fetchDocs();
  };

  return (
    <PageBackground variant="documents">
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Document Management</h1>
            <p className="text-muted-foreground">Track documents, uploads, and expiry dates.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <Button onClick={() => { resetForm(); setOpen(true); }} size="sm" className="h-9 sm:h-10">
              <Plus className="h-4 w-4 mr-2" />Add Document
            </Button>
          </div>
        </div>

        <DocumentSummary {...summary} />

        {urgentDocs.length > 0 && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5 text-destructive" />
                <span className="font-semibold text-destructive text-sm sm:text-base">Expiry Alerts ({urgentDocs.length})</span>
              </div>
              <ul className="space-y-2">
                {urgentDocs.map(doc => {
                  const s = getExpiryStatus(doc.expiry_date);
                  return (
                    <li key={doc.id} className="text-sm flex items-center gap-2">
                      <s.icon className="h-3.5 w-3.5 text-destructive shrink-0" />
                      <span className="font-medium truncate">{doc.name}</span>
                      <span className="text-muted-foreground hidden sm:inline">({doc.type})</span>
                      <span className="text-destructive font-medium ml-auto text-xs sm:text-sm">{s.label}</span>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="pb-4">
            <div className="flex flex-col gap-3">
              <CardTitle className="text-base sm:text-lg">All Documents</CardTitle>
              <div className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[140px] sm:min-w-[180px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 w-full" />
                </div>
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-[120px] sm:w-[140px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {docTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[120px] sm:w-[140px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="valid">Valid</SelectItem>
                    <SelectItem value="expiring">Expiring/Expired</SelectItem>
                    <SelectItem value="expired">Expired Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="py-12 text-center text-muted-foreground">Loading documents...</div>
            ) : (
              <DocumentTable docs={filteredDocs} onEdit={handleEdit} onDelete={handleDelete} />
            )}
          </CardContent>
        </Card>

        <DocumentForm
          open={open}
          onOpenChange={handleOpenChange}
          form={form}
          setForm={setForm}
          file={file}
          setFile={setFile}
          onSubmit={handleSubmit}
          uploading={uploading}
          isEditing={!!editingId}
        />
      </div>
    </PageBackground>
  );
};

export default Documents;
