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
    <Card>
      <CardContent className="p-4 text-center">
        <DollarSign className="h-6 w-6 mx-auto text-primary mb-1" />
        <p className="text-xs text-muted-foreground">Total Revenue</p>
        <p className="text-xl font-bold">{CUR} {totalRevenue.toFixed(2)}</p>
      </CardContent>
    </Card>
    <Card>
      <CardContent className="p-4 text-center">
        <ShoppingBag className="h-6 w-6 mx-auto text-primary mb-1" />
        <p className="text-xs text-muted-foreground">Transactions</p>
        <p className="text-xl font-bold">{totalTransactions}</p>
      </CardContent>
    </Card>
    <Card>
      <CardContent className="p-4 text-center">
        <TrendingUp className="h-6 w-6 mx-auto text-green-500 mb-1" />
        <p className="text-xs text-muted-foreground">Avg Transaction</p>
        <p className="text-xl font-bold">{CUR} {avgTransaction.toFixed(2)}</p>
      </CardContent>
    </Card>
    <Card>
      <CardContent className="p-4 text-center">
        <p className="text-xs text-muted-foreground">Tax Collected</p>
        <p className="text-xl font-bold">{CUR} {totalTax.toFixed(2)}</p>
      </CardContent>
    </Card>
    <Card>
      <CardContent className="p-4 text-center">
        <TrendingDown className="h-6 w-6 mx-auto text-destructive mb-1" />
        <p className="text-xs text-muted-foreground">Discounts Given</p>
        <p className="text-xl font-bold">-{CUR} {totalDiscount.toFixed(2)}</p>
      </CardContent>
    </Card>
  </div>
);

export default SalesSummaryCards;
