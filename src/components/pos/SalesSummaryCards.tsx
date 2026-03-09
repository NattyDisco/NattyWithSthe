import { Card, CardContent } from "@/components/ui/card";
import { DollarSign, ShoppingBag, TrendingUp, TrendingDown } from "lucide-react";

const CUR = "M";

interface Props {
  totalRevenue: number;
  totalTransactions: number;
  avgTransaction: number;
  totalTax: number;
  totalDiscount: number;
}

const SalesSummaryCards = ({ totalRevenue, totalTransactions, avgTransaction, totalTax, totalDiscount }: Props) => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
    <Card className="border-l-4 border-l-primary bg-primary/5">
      <CardContent className="p-4 text-center">
        <DollarSign className="h-6 w-6 mx-auto text-primary mb-1" />
        <p className="text-xs text-muted-foreground">Total Revenue</p>
        <p className="text-xl font-bold text-primary">{CUR} {totalRevenue.toFixed(2)}</p>
      </CardContent>
    </Card>
    <Card className="border-l-4 border-l-info bg-info/5">
      <CardContent className="p-4 text-center">
        <ShoppingBag className="h-6 w-6 mx-auto text-info mb-1" />
        <p className="text-xs text-muted-foreground">Transactions</p>
        <p className="text-xl font-bold text-info">{totalTransactions}</p>
      </CardContent>
    </Card>
    <Card className="border-l-4 border-l-success bg-success/5">
      <CardContent className="p-4 text-center">
        <TrendingUp className="h-6 w-6 mx-auto text-success mb-1" />
        <p className="text-xs text-muted-foreground">Avg Transaction</p>
        <p className="text-xl font-bold text-success">{CUR} {avgTransaction.toFixed(2)}</p>
      </CardContent>
    </Card>
    <Card className="border-l-4 border-l-warning bg-warning/5">
      <CardContent className="p-4 text-center">
        <DollarSign className="h-6 w-6 mx-auto text-warning mb-1" />
        <p className="text-xs text-muted-foreground">Tax Collected</p>
        <p className="text-xl font-bold text-warning">{CUR} {totalTax.toFixed(2)}</p>
      </CardContent>
    </Card>
    <Card className="border-l-4 border-l-destructive bg-destructive/5">
      <CardContent className="p-4 text-center">
        <TrendingDown className="h-6 w-6 mx-auto text-destructive mb-1" />
        <p className="text-xs text-muted-foreground">Discounts Given</p>
        <p className="text-xl font-bold text-destructive">-{CUR} {totalDiscount.toFixed(2)}</p>
      </CardContent>
    </Card>
  </div>
);

export default SalesSummaryCards;
