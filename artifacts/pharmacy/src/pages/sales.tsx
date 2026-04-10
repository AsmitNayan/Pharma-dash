import { useGetSales } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Sales() {
  const { data: sales, isLoading } = useGetSales();

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Sales History</h1>
        <p className="text-muted-foreground text-sm">A complete log of all pharmacy transactions.</p>
      </div>

      <Card className="shadow-sm border-border overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[120px] font-semibold text-foreground">Sale ID</TableHead>
                <TableHead className="font-semibold text-foreground">Date & Time</TableHead>
                <TableHead className="font-semibold text-foreground">Medicine</TableHead>
                <TableHead className="font-semibold text-foreground text-right">Qty</TableHead>
                <TableHead className="text-right font-semibold text-foreground">Total Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-[60px]" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-[120px]" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-[180px]" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-5 w-[40px] ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-5 w-[80px] ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : sales && sales.length > 0 ? (
                sales.map((sale) => (
                  <TableRow key={sale.sale_id} className="hover:bg-muted/30 transition-colors" data-testid={`row-sale-${sale.sale_id}`}>
                    <TableCell className="font-mono text-muted-foreground">
                      <Badge variant="outline" className="font-mono text-xs border-border/50">
                        #{sale.sale_id.toString().padStart(5, '0')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {new Date(sale.sale_date).toLocaleString('en-US', { 
                        month: 'short', day: 'numeric', year: 'numeric', 
                        hour: 'numeric', minute: '2-digit' 
                      })}
                    </TableCell>
                    <TableCell className="font-medium">{sale.medicine_name}</TableCell>
                    <TableCell className="text-right font-mono">{sale.quantity_sold}</TableCell>
                    <TableCell className="text-right font-bold text-primary font-mono text-base">
                      ${sale.total_price.toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-64 text-center">
                    <div className="flex flex-col items-center justify-center text-muted-foreground">
                      <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                        <FileText className="h-6 w-6 opacity-50" />
                      </div>
                      <p className="font-medium text-foreground">No sales recorded yet</p>
                      <p className="text-sm">Process a new transaction in the Billing section to see it here.</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
