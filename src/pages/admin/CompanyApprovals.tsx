import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building2, CheckCircle2, XCircle, ArrowLeft, Search, Filter } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageBackground } from "@/components/PageBackground";

type Company = {
  id: string;
  company_name: string;
  trading_name: string | null;
  registration_number: string;
  country: string;
  city: string;
  email: string | null;
  phone: string | null;
  status: string;
  subscription_plan: string;
  max_employees: number;
  created_at: string;
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
};

export default function CompanyApprovals() {
  const navigate = useNavigate();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("pending_approval");
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [actionType, setActionType] = useState<"approve" | "reject" | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchCompanies = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let query = supabase
        .from("companies")
        .select("*")
        .order("created_at", { ascending: false });

      if (filterStatus !== "all") {
        query = query.eq("status", filterStatus);
      }

      const { data, error } = await query;
      if (error) throw error;
      setCompanies((data || []) as Company[]);
    } catch (err) {
      console.error("Error fetching companies:", err);
      toast.error("Failed to load companies");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, [filterStatus]);

  const filteredCompanies = companies.filter(c => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.company_name.toLowerCase().includes(q) ||
      c.registration_number.toLowerCase().includes(q) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      (c.trading_name && c.trading_name.toLowerCase().includes(q))
    );
  });

  const pendingCount = companies.filter(c => c.status === "pending_approval").length;

  const handleApprove = async () => {
    if (!selectedCompany) return;
    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data: approvedData, error: approveError } = await supabase.rpc("approve_company", {
        p_company_id: selectedCompany.id,
        p_approved_by: user.id,
      });

      if (approveError) throw approveError;

      const pendingAdmin = approvedData?.[0];
      if (pendingAdmin?.out_email && pendingAdmin?.out_password_hash) {
        const { error: signUpError } = await supabase.auth.signUp({
          email: pendingAdmin.out_email,
          password: pendingAdmin.out_password_hash,
          options: {
            data: {
              name: pendingAdmin.out_display_name,
              phone: pendingAdmin.out_phone,
              job_title: pendingAdmin.out_job_title,
            },
          },
        });

        if (signUpError) {
          console.error("Failed to create admin auth user:", signUpError);
          toast.error("Company approved, but failed to create admin login. Please contact support.");
        } else {
          toast.success(`Company "${selectedCompany.company_name}" approved. Admin account created.`);
        }
      } else {
        toast.success(`Company "${selectedCompany.company_name}" approved successfully`);
      }

      setSelectedCompany(null);
      setActionType(null);
      fetchCompanies();
    } catch (err: any) {
      toast.error(err.message || "Failed to approve company");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!selectedCompany) return;
    if (!rejectionReason.trim()) {
      toast.error("Please provide a rejection reason");
      return;
    }
    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase.rpc("reject_company", {
        p_company_id: selectedCompany.id,
        p_rejected_by: user.id,
        p_rejection_reason: rejectionReason.trim(),
      });

      if (error) throw error;

      toast.success(`Company "${selectedCompany.company_name}" rejected`);
      setSelectedCompany(null);
      setActionType(null);
      setRejectionReason("");
      fetchCompanies();
    } catch (err: any) {
      toast.error(err.message || "Failed to reject company");
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending_approval":
        return <Badge variant="outline" className="bg-warning/15 text-warning border-warning/30">Pending Approval</Badge>;
      case "active":
        return <Badge variant="outline" className="bg-success/15 text-success border-success/30">Active</Badge>;
      case "rejected":
        return <Badge variant="outline" className="bg-destructive/15 text-destructive border-destructive/30">Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <PageBackground variant="dashboard">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Company Approvals</h1>
            <p className="text-muted-foreground">
              {pendingCount > 0 ? (
                <span className="text-warning font-medium">{pendingCount} pending approval{pendingCount !== 1 ? 's' : ''}</span>
              ) : (
                "No pending approvals"
              )}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <CardTitle>Companies</CardTitle>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search companies..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 w-full sm:w-64"
                  />
                </div>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending_approval">Pending Approval</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground py-4">Loading...</p>
            ) : filteredCompanies.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">No companies found.</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Company</TableHead>
                      <TableHead>Registration</TableHead>
                      <TableHead>Country</TableHead>
                      <TableHead>Plan</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCompanies.map((company) => (
                      <TableRow key={company.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{company.company_name}</p>
                            {company.trading_name && (
                              <p className="text-xs text-muted-foreground">{company.trading_name}</p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{company.registration_number}</TableCell>
                        <TableCell>{company.country}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="capitalize">{company.subscription_plan}</Badge>
                        </TableCell>
                        <TableCell>{getStatusBadge(company.status)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(company.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right">
                          {company.status === "pending_approval" && (
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-success border-success/30 hover:bg-success/10"
                                onClick={() => { setSelectedCompany(company); setActionType("approve"); }}
                              >
                                <CheckCircle2 className="h-4 w-4 mr-1" /> Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-destructive border-destructive/30 hover:bg-destructive/10"
                                onClick={() => { setSelectedCompany(company); setActionType("reject"); }}
                              >
                                <XCircle className="h-4 w-4 mr-1" /> Reject
                              </Button>
                            </div>
                          )}
                          {company.status === "rejected" && company.rejection_reason && (
                            <span className="text-xs text-muted-foreground" title={company.rejection_reason}>
                              {company.rejection_reason.substring(0, 30)}...
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Approve Dialog */}
        <Dialog open={!!(selectedCompany && actionType === "approve")} onOpenChange={(open) => !open && setSelectedCompany(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Approve Company</DialogTitle>
              <DialogDescription>
                Are you sure you want to approve <strong>{selectedCompany?.company_name}</strong>?
                This will allow them to log in and use the system.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setSelectedCompany(null); setActionType(null); }} disabled={submitting}>
                Cancel
              </Button>
              <Button onClick={handleApprove} disabled={submitting} className="bg-success hover:bg-success/90">
                {submitting ? "Approving..." : "Approve Company"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Reject Dialog */}
        <Dialog open={!!(selectedCompany && actionType === "reject")} onOpenChange={(open) => !open && setSelectedCompany(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject Company</DialogTitle>
              <DialogDescription>
                Please provide a reason for rejecting <strong>{selectedCompany?.company_name}</strong>.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Rejection Reason</Label>
                <Textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Enter the reason for rejection..."
                  rows={4}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setSelectedCompany(null); setActionType(null); setRejectionReason(""); }} disabled={submitting}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleReject} disabled={submitting}>
                {submitting ? "Rejecting..." : "Reject Company"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </PageBackground>
  );
}
