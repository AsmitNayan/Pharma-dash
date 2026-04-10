import { useGetDashboardSummary, useGetAlerts } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Pill, AlertTriangle, AlertCircle, CalendarClock, DollarSign, Activity } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary();
  const { data: alerts, isLoading: isLoadingAlerts } = useGetAlerts();

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard Overview</h1>
        <p className="text-muted-foreground text-sm">Monitor your pharmacy operations and critical alerts.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {isLoadingSummary ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <Skeleton className="h-4 w-[100px]" />
                <Skeleton className="h-4 w-4 rounded-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-[60px]" />
              </CardContent>
            </Card>
          ))
        ) : summary ? (
          <>
            <Card className="shadow-sm border-l-4 border-l-primary hover-elevate transition-all">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Sales Today</CardTitle>
                <DollarSign className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="stat-sales-today">${summary.total_sales_today.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground mt-1">From {summary.total_sales_count} transactions</p>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-l-4 border-l-emerald-500 hover-elevate transition-all">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Medicines</CardTitle>
                <Pill className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="stat-total-medicines">{summary.total_medicines}</div>
                <p className="text-xs text-muted-foreground mt-1">Items in inventory</p>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-l-4 border-l-destructive hover-elevate transition-all">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Low Stock</CardTitle>
                <AlertCircle className="h-4 w-4 text-destructive" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-destructive" data-testid="stat-low-stock">{summary.low_stock_count}</div>
                <p className="text-xs text-muted-foreground mt-1">Items below threshold</p>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-l-4 border-l-orange-500 hover-elevate transition-all">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Expiring Soon</CardTitle>
                <CalendarClock className="h-4 w-4 text-orange-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-500" data-testid="stat-expiring">{summary.expiring_soon_count}</div>
                <p className="text-xs text-muted-foreground mt-1">Items expiring &lt; 30 days</p>
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="shadow-sm md:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-500" />
                  Critical Action Items
                </CardTitle>
                <CardDescription>Items that require immediate attention</CardDescription>
              </div>
              <Link href="/alerts" className="text-sm text-primary hover:underline font-medium" data-testid="link-view-all-alerts">
                View All Alerts &rarr;
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {isLoadingAlerts ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : alerts ? (
              <div className="space-y-4">
                {alerts.expired.length > 0 && alerts.expired.slice(0, 3).map((med) => (
                  <div key={`expired-${med.medicine_id}`} className="flex items-center justify-between p-4 border border-destructive/20 bg-destructive/5 rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className="bg-destructive/10 p-2 rounded-full">
                        <AlertCircle className="h-5 w-5 text-destructive" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{med.name}</p>
                        <p className="text-xs text-muted-foreground">Expired on: {new Date(med.expiry_date).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <Badge variant="destructive" className="font-medium">Expired</Badge>
                  </div>
                ))}
                
                {alerts.low_stock.length > 0 && alerts.low_stock.slice(0, 3).map((med) => (
                  <div key={`low-${med.medicine_id}`} className="flex items-center justify-between p-4 border border-red-500/20 bg-red-500/5 rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className="bg-red-500/10 p-2 rounded-full">
                        <Activity className="h-5 w-5 text-red-500" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{med.name}</p>
                        <p className="text-xs text-muted-foreground">Only {med.quantity} remaining in stock</p>
                      </div>
                    </div>
                    <Badge variant="destructive" className="font-medium">Low Stock</Badge>
                  </div>
                ))}

                {alerts.expired.length === 0 && alerts.low_stock.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-500/10 mb-4">
                      <Pill className="h-6 w-6 text-emerald-500" />
                    </div>
                    <p className="font-medium text-foreground">All clear</p>
                    <p className="text-sm">No critical alerts at this time.</p>
                  </div>
                )}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
