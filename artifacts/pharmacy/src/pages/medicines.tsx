import { useState } from "react";
import { Link } from "wouter";
import { useDebounce } from "@/hooks/use-mobile"; // Reusing mobile hook file for debounce if needed, or we can use custom ref-based debounce. Wait, let's just use local state and simple onChange.
import { useGetMedicines, useDeleteMedicine, getGetMedicinesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Search, Edit, Trash2, Plus, PackageOpen } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { MedicineStatus } from "@workspace/api-client-react/src/generated/api.schemas";

// A simple debounce hook inline
function useDebounceValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  import("react").then(React => {
    React.useEffect(() => {
      const handler = setTimeout(() => {
        setDebouncedValue(value);
      }, delay);
      return () => {
        clearTimeout(handler);
      };
    }, [value, delay]);
  });
  return debouncedValue;
}

export default function Medicines() {
  const [search, setSearch] = useState("");
  // Simple debounce
  const [debouncedSearch, setDebouncedSearch] = useState("");
  import("react").then(React => {
    React.useEffect(() => {
      const handler = setTimeout(() => setDebouncedSearch(search), 300);
      return () => clearTimeout(handler);
    }, [search]);
  });

  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: medicines, isLoading } = useGetMedicines({ search: debouncedSearch || undefined });
  const deleteMedicine = useDeleteMedicine();

  const [deleteId, setDeleteId] = useState<number | null>(null);

  const handleDelete = () => {
    if (!deleteId) return;
    deleteMedicine.mutate({ id: deleteId }, {
      onSuccess: () => {
        toast({ title: "Medicine deleted successfully" });
        queryClient.invalidateQueries({ queryKey: getGetMedicinesQueryKey() });
        setDeleteId(null);
      },
      onError: () => {
        toast({ variant: "destructive", title: "Failed to delete medicine" });
        setDeleteId(null);
      }
    });
  };

  const getStatusBadge = (status: MedicineStatus) => {
    switch (status) {
      case "normal":
        return <Badge className="bg-emerald-500 hover:bg-emerald-600 border-none shadow-none text-white">Normal</Badge>;
      case "low_stock":
        return <Badge variant="destructive" className="border-none shadow-none">Low Stock</Badge>;
      case "expiring_soon":
        return <Badge className="bg-orange-500 hover:bg-orange-600 border-none shadow-none text-white">Expiring Soon</Badge>;
      case "expired":
        return <Badge className="bg-red-900 hover:bg-red-950 border-none shadow-none text-white">Expired</Badge>;
    }
  };

  const getRowClassName = (status: MedicineStatus) => {
    switch (status) {
      case "low_stock": return "bg-red-50/50 dark:bg-red-950/20";
      case "expiring_soon": return "bg-orange-50/50 dark:bg-orange-950/20";
      case "expired": return "bg-red-100/50 dark:bg-red-900/20";
      default: return "";
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Medicines Directory</h1>
          <p className="text-muted-foreground text-sm">Manage inventory, prices, and stock levels.</p>
        </div>
        <Link href="/add-medicine">
          <Button className="w-full sm:w-auto shadow-sm" data-testid="button-add-medicine-header">
            <Plus className="mr-2 h-4 w-4" /> Add Medicine
          </Button>
        </Link>
      </div>

      <Card className="shadow-sm border-border">
        <CardContent className="p-0">
          <div className="p-4 border-b border-border flex items-center gap-2">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search medicines by name..."
                className="pl-9 h-10 bg-muted/50 border-border/50 focus-visible:bg-background"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                data-testid="input-search-medicines"
              />
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="font-semibold text-foreground">Name</TableHead>
                  <TableHead className="font-semibold text-foreground">Price</TableHead>
                  <TableHead className="font-semibold text-foreground">Stock</TableHead>
                  <TableHead className="font-semibold text-foreground">Expiry Date</TableHead>
                  <TableHead className="font-semibold text-foreground">Status</TableHead>
                  <TableHead className="text-right font-semibold text-foreground">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-5 w-[150px]" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-[60px]" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-[60px]" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-[80px]" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-[80px] ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : medicines && medicines.length > 0 ? (
                  medicines.map((med) => (
                    <TableRow 
                      key={med.medicine_id} 
                      className={getRowClassName(med.status)}
                      data-testid={`row-medicine-${med.medicine_id}`}
                    >
                      <TableCell className="font-medium">{med.name}</TableCell>
                      <TableCell>${med.price.toFixed(2)}</TableCell>
                      <TableCell>
                        <span className={med.quantity <= 10 ? "text-destructive font-medium" : ""}>
                          {med.quantity}
                        </span>
                      </TableCell>
                      <TableCell>{new Date(med.expiry_date).toLocaleDateString()}</TableCell>
                      <TableCell>{getStatusBadge(med.status)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Link href={`/add-medicine?id=${med.medicine_id}`}>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" data-testid={`button-edit-${med.medicine_id}`}>
                              <Edit className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            onClick={() => setDeleteId(med.medicine_id)}
                            data-testid={`button-delete-${med.medicine_id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-48 text-center">
                      <div className="flex flex-col items-center justify-center text-muted-foreground">
                        <PackageOpen className="h-10 w-10 mb-2 opacity-50" />
                        <p className="text-sm font-medium">No medicines found</p>
                        <p className="text-xs opacity-70">Try adjusting your search or add a new medicine.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the medicine from the inventory.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete} 
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              {deleteMedicine.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
