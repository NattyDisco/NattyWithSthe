import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useBranches } from "@/hooks/useBranches";
import { useUserRole } from "@/hooks/useUserRole";
import { useEmployees } from "@/context/EmployeeContext";
import { Building2, Plus, Trash2, Check } from "lucide-react";

const BranchesSection = () => {
  const { companyId } = useEmployees();
  const { branches, addBranch, deleteBranch, activeBranchId, setActiveBranchId } = useBranches(companyId);
  const { isAdmin } = useUserRole();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");

  const handleAdd = async () => {
    if (!name.trim()) return;
    const b = await addBranch({ name: name.trim(), address: address.trim() || undefined, phone: phone.trim() || undefined });
    if (b) { setName(""); setAddress(""); setPhone(""); setOpen(false); }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2"><Building2 className="h-5 w-5" />Branches</CardTitle>
          <CardDescription>Manage your business locations. Set an active branch to scope data.</CardDescription>
        </div>
        {isAdmin && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button size="sm"><Plus className="h-4 w-4 mr-1" />Add</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add Branch</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label>Name *</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
                <div><Label>Address</Label><Input value={address} onChange={(e) => setAddress(e.target.value)} /></div>
                <div><Label>Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
                <Button onClick={handleAdd} className="w-full">Create</Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow><TableHead>Name</TableHead><TableHead>Address</TableHead><TableHead>Phone</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {branches.map((b) => (
              <TableRow key={b.id}>
                <TableCell className="font-medium">{b.name}</TableCell>
                <TableCell>{b.address || "—"}</TableCell>
                <TableCell>{b.phone || "—"}</TableCell>
                <TableCell>{activeBranchId === b.id ? <Badge>Active</Badge> : <Badge variant="outline">—</Badge>}</TableCell>
                <TableCell className="text-right space-x-2">
                  <Button size="sm" variant="outline" onClick={() => setActiveBranchId(activeBranchId === b.id ? null : b.id)}>
                    <Check className="h-3 w-3 mr-1" />{activeBranchId === b.id ? "Unset" : "Set Active"}
                  </Button>
                  {isAdmin && (
                    <Button size="sm" variant="ghost" onClick={() => confirm(`Delete ${b.name}?`) && deleteBranch(b.id)}>
                      <Trash2 className="h-3 w-3 text-destructive" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default BranchesSection;
