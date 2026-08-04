import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ShoppingCart, Package, TrendingUp, ClipboardCheck } from "lucide-react";
import POS from "@/pages/POS";
import StockManagement from "./StockManagement";
import SalesTracker from "./SalesTracker";
import StockCount from "./StockCount";
import { PageBackground } from "@/components/PageBackground";

const POSLayout = () => {
  const [tab, setTab] = useState("pos");

  return (
    <PageBackground variant="pos">
      <div className="space-y-4">
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid w-full grid-cols-4 max-w-2xl">
          <TabsTrigger value="pos" className="gap-1.5">
            <ShoppingCart className="h-4 w-4" />
            <span className="hidden sm:inline">POS</span>
          </TabsTrigger>
          <TabsTrigger value="stock" className="gap-1.5">
            <Package className="h-4 w-4" />
            <span className="hidden sm:inline">Stock</span>
          </TabsTrigger>
          <TabsTrigger value="sales" className="gap-1.5">
            <TrendingUp className="h-4 w-4" />
            <span className="hidden sm:inline">Sales</span>
          </TabsTrigger>
          <TabsTrigger value="count" className="gap-1.5">
            <ClipboardCheck className="h-4 w-4" />
            <span className="hidden sm:inline">Count</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pos"><POS /></TabsContent>
        <TabsContent value="stock"><StockManagement /></TabsContent>
        <TabsContent value="sales"><SalesTracker /></TabsContent>
        <TabsContent value="count"><StockCount /></TabsContent>
      </Tabs>
      </div>
    </PageBackground>
  );
};

export default POSLayout;
