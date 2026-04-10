import { useGetAlerts } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertCircle, AlertTriangle, Clock, Link as LinkIcon, Edit } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Medicine } from "@workspace/api-client-react/src/generated/api.schemas";

export default function Alerts() {
  const { data: alerts, isLoading } = useGetAlerts();

  const renderMedicineTable = (medicines: Medicine[], emptyMessage: string) => {
    if (medicines.length === 0) {
      return <div className="py-8 text-center text-sm text-muted-foreground">{emptyMessage}</div>;
    }
    return (
      <Table>
        <TableHeader className="bg-muted/20">
          <TableRow className="hover:bg-transparent">
            <TableHead>Medicine</TableHead>
            <TableHead>Stock</TableHead>
            <TableHead>Expiry</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {medicines.map((med) => (
            <TableRow key={med.medicine_id}>
              <TableCell className="font-medium">{med.name}</TableCell>
              <TableCell>
                <span className={med.quantity <= 10 ? "text-destructive font-semibold" : ""}>{med.quantity}</span>
              </TableCell>
              <TableCell className="font-mono text-sm">{new Date(med.expiry_date).toLocaleDateString()}</TableCell>
              <TableCell className="text-right">
                <Link href={`/add-medicine?id=${med.medicine_id}`}>
                  <button className="text-xs text-primary hover:underline inline-flex items-center gap-1">
                    <Edit className="h-3 w-3" /> Edit
                  </button>
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">System Alerts</h1>
        <p className="text-muted-foreground text-sm">Review expiring items and low stock warnings.</p>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          {[1, 2, 3].map(i => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-32 w-full" /></CardContent></Card>
          ))}
        </div>
      ) : alerts ? (
        <div className="space-y-6">
          <Card className="border-destructive/30 shadow-sm overflow-hidden">
            <div className="h-1 w-full bg-destructive" />
            <CardHeader className="pb-3 bg-destructive/5">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2 text-destructive">
                  <AlertCircle className="h-5 w-5" /> Expired Items
                </CardTitle>
                <Badge variant="destructive" className="rounded-full px-2.5 shadow-sm">
                  {alerts.expired.length}
                </Badge>
              </div>
              <CardDescription className="text-destructive/80">These items have passed their expiration date and must be removed.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {renderMedicineTable(alerts.expired, "No expired items. Good job!")}
            </CardContent>
          </Card>

          <Card className="border-red-500/30 shadow-sm overflow-hidden">
            <div className="h-1 w-full bg-red-500" />
            <CardHeader className="pb-3 bg-red-500/5">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2 text-red-600 dark:text-red-400">
                  <AlertTriangle className="h-5 w-5" /> Low Stock
                </CardTitle>
                <Badge className="bg-red-500 hover:bg-red-600 rounded-full px-2.5 shadow-sm">
                  {alerts.low_stock.length}
                </Badge>
              </div>
              <CardDescription className="text-red-600/80 dark:text-red-400/80">Inventory below safe threshold (≤ 10 items).</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {renderMedicineTable(alerts.low_stock, "Stock levels are healthy.")}
            </CardContent>
          </Card>

          <Card className="border-orange-500/30 shadow-sm overflow-hidden">
            <div className="h-1 w-full bg-orange-500" />
            <CardHeader className="pb-3 bg-orange-500/5">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2 text-orange-600 dark:text-orange-400">
                  <Clock className="h-5 w-5" /> Expiring Soon
                </CardTitle>
                <Badge className="bg-orange-500 hover:bg-orange-600 rounded-full px-2.5 shadow-sm">
                  {alerts.expiring_soon.length}
                </Badge>
              </div>
              <CardDescription className="text-orange-600/80 dark:text-orange-400/80">Items expiring within the next 30 days.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {renderMedicineTable(alerts.expiring_soon, "No items expiring soon.")}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
