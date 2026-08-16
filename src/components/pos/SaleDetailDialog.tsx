import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ReceiptText } from "lucide-react";
import type { SaleRecord } from "@/hooks/useSales";

const CUR = "M";

interface Props {
  sale: SaleRecord | null;
  onClose: () => void;
}

const SaleDetailDialog = ({ sale, onClose }: Props) => (
  <Dialog open={!!sale} onOpenChange={() => onClose()}>
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <ReceiptText className="h-5 w-5" /> Sale {sale?.sale_number}
        </DialogTitle>
        <DialogDescription>
          {sale?.sale_date ? new Date(sale.sale_date).toLocaleString() : ""}
        </DialogDescription>
      </DialogHeader>
      <div className="flex-1 overflow-y-auto min-h-0">
        {sale && (
          <div className="space-y-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sale.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.product_name}</TableCell>
                  <TableCell className="text-right">{item.quantity}</TableCell>
                  <TableCell className="text-right">{CUR} {item.unit_price.toFixed(2)}</TableCell>
                  <TableCell className="text-right">{CUR} {item.total.toFixed(2)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="border-t pt-2 space-y-1 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{CUR} {sale.subtotal.toFixed(2)}</span></div>
            {sale.discount_total > 0 && (
              <div className="flex justify-between text-muted-foreground"><span>Discount</span><span>-{CUR} {sale.discount_total.toFixed(2)}</span></div>
            )}
            <div className="flex justify-between"><span>Tax (15%)</span><span>{CUR} {sale.tax.toFixed(2)}</span></div>
            <div className="flex justify-between font-bold text-base border-t pt-1"><span>Total</span><span>{CUR} {sale.total.toFixed(2)}</span></div>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Payment</span>
            <Badge variant="outline">{sale.payment_method}</Badge>
          </div>
         </div>
       )}
        </div>
         <DialogFooter>
           <Button variant="outline" onClick={onClose} className="h-10">Close</Button>
         </DialogFooter>
       </DialogContent>
  </Dialog>
);

export default SaleDetailDialog;
