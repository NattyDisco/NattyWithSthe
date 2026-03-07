import { Card, CardContent } from "@/components/ui/card";
import { FileText, AlertTriangle, XCircle, CheckCircle } from "lucide-react";

interface Props {
  total: number;
  valid: number;
  expiring: number;
  expired: number;
}

const DocumentSummary = ({ total, valid, expiring, expired }: Props) => {
  const cards = [
    { label: "Total Documents", value: total, icon: FileText, color: "text-primary" },
    { label: "Valid", value: valid, icon: CheckCircle, color: "text-success" },
    { label: "Expiring Soon", value: expiring, icon: AlertTriangle, color: "text-warning" },
    { label: "Expired", value: expired, icon: XCircle, color: "text-destructive" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {cards.map((c) => (
        <Card key={c.label}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className={`p-2 rounded-lg bg-muted ${c.color}`}>
              <c.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{c.value}</p>
              <p className="text-xs text-muted-foreground">{c.label}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default DocumentSummary;
