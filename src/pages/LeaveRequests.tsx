import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { initialLeaveRequests, LeaveRequest } from "@/data/mockData";
import { Check, X } from "lucide-react";

const statusStyles = {
  pending: "bg-warning/15 text-warning border-warning/30",
  approved: "bg-success/15 text-success border-success/30",
  rejected: "bg-destructive/15 text-destructive border-destructive/30",
};

const LeaveRequests = () => {
  const [requests, setRequests] = useState<LeaveRequest[]>(initialLeaveRequests);

  const updateStatus = (id: string, status: 'approved' | 'rejected') => {
    setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Leave Requests</h1>
        <p className="text-muted-foreground">Approve or reject employee leave requests.</p>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>From</TableHead>
                <TableHead>To</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map(req => (
                <TableRow key={req.id}>
                  <TableCell className="font-medium">{req.employeeName}</TableCell>
                  <TableCell>{req.type}</TableCell>
                  <TableCell>{req.startDate}</TableCell>
                  <TableCell>{req.endDate}</TableCell>
                  <TableCell>{req.reason}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={statusStyles[req.status]}>
                      {req.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right space-x-1">
                    {req.status === 'pending' && (
                      <>
                        <Button size="sm" variant="outline" className="text-success" onClick={() => updateStatus(req.id, 'approved')}>
                          <Check className="h-4 w-4 mr-1" />Approve
                        </Button>
                        <Button size="sm" variant="outline" className="text-destructive" onClick={() => updateStatus(req.id, 'rejected')}>
                          <X className="h-4 w-4 mr-1" />Reject
                        </Button>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default LeaveRequests;
