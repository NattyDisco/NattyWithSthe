import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, Trash2, Edit, AlertTriangle, CheckCircle, XCircle } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export interface DocRecord {
  id: string;
  name: string;
  type: string;
  registered_date: string;
  expiry_date: string;
  file_url: string | null;
  user_id: string;
  created_at: string;
  notes?: string | null;
}

export const getExpiryStatus = (expiryDate: string) => {
  const now = new Date();
  const expiry = new Date(expiryDate);
  const daysLeft = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return { label: 'Expired', style: 'bg-destructive/15 text-destructive border-destructive/30', icon: XCircle, urgent: true, daysLeft };
  if (daysLeft <= 10) return { label: `${daysLeft}d left`, style: 'bg-destructive/15 text-destructive border-destructive/30', icon: AlertTriangle, urgent: true, daysLeft };
  if (daysLeft <= 30) return { label: `${daysLeft}d left`, style: 'bg-warning/15 text-warning border-warning/30', icon: AlertTriangle, urgent: false, daysLeft };
  if (daysLeft <= 90) return { label: `${daysLeft}d left`, style: 'bg-primary/10 text-primary border-primary/30', icon: CheckCircle, urgent: false, daysLeft };
  return { label: 'Valid', style: 'bg-success/15 text-success border-success/30', icon: CheckCircle, urgent: false, daysLeft };
};

interface Props {
  docs: DocRecord[];
  onEdit: (doc: DocRecord) => void;
  onDelete: (id: string) => void;
}

const DocumentTable = ({ docs, onEdit, onDelete }: Props) => {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="whitespace-nowrap">Document</TableHead>
            <TableHead className="whitespace-nowrap">Type</TableHead>
            <TableHead className="whitespace-nowrap">Registered</TableHead>
            <TableHead className="whitespace-nowrap">Expiry</TableHead>
            <TableHead className="whitespace-nowrap">Status</TableHead>
            <TableHead className="whitespace-nowrap">File</TableHead>
            <TableHead className="text-right whitespace-nowrap">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {docs.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                No documents found. Add your first document to start tracking.
              </TableCell>
            </TableRow>
          )}
          {docs.map(doc => {
            const status = getExpiryStatus(doc.expiry_date);
            return (
              <TableRow key={doc.id} className={status.urgent ? "bg-destructive/5" : ""}>
                <TableCell>
                  <div>
                    <span className="font-medium whitespace-nowrap">{doc.name}</span>
                    {doc.notes && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{doc.notes}</p>}
                  </div>
                </TableCell>
                <TableCell><Badge variant="secondary">{doc.type}</Badge></TableCell>
                <TableCell className="text-muted-foreground whitespace-nowrap">{doc.registered_date}</TableCell>
                <TableCell className="whitespace-nowrap">{doc.expiry_date}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={status.style}>
                    <status.icon className="h-3 w-3 mr-1" />{status.label}
                  </Badge>
                </TableCell>
                <TableCell>
                  {doc.file_url ? (
                    <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
                      <Button size="sm" variant="ghost"><Download className="h-4 w-4" /></Button>
                    </a>
                  ) : <span className="text-muted-foreground text-xs">—</span>}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button size="sm" variant="ghost" onClick={() => onEdit(doc)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="ghost" className="text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete "{doc.name}"?</AlertDialogTitle>
                          <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => onDelete(doc.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
};

export default DocumentTable;
