import { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Receipt, ShoppingCart } from "lucide-react";
import { useGetMedicines, useCreateSale, getGetSalesQueryKey, getGetMedicinesQueryKey, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const saleSchema = z.object({
  medicine_id: z.string().min(1, "Please select a medicine"),
  quantity_sold: z.coerce.number().min(1, "Quantity must be at least 1"),
});

type SaleFormValues = z.infer<typeof saleSchema>;

export default function Billing() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: medicines, isLoading: isLoadingMedicines } = useGetMedicines();
  const createSale = useCreateSale();

  const form = useForm<SaleFormValues>({
    resolver: zodResolver(saleSchema),
    defaultValues: {
      medicine_id: "",
      quantity_sold: 1,
    },
  });

  const selectedMedId = form.watch("medicine_id");
  const quantitySold = form.watch("quantity_sold");

  const selectedMed = useMemo(() => {
    return medicines?.find(m => m.medicine_id.toString() === selectedMedId);
  }, [medicines, selectedMedId]);

  const totalAmount = (selectedMed?.price || 0) * (quantitySold || 0);

  const onSubmit = (data: SaleFormValues) => {
    if (selectedMed && data.quantity_sold > selectedMed.quantity) {
      toast({
        variant: "destructive",
        title: "Insufficient Stock",
        description: `Only ${selectedMed.quantity} units available.`,
      });
      return;
    }

    createSale.mutate(
      { data: { medicine_id: parseInt(data.medicine_id, 10), quantity_sold: data.quantity_sold } },
      {
        onSuccess: () => {
          toast({ title: "Sale processed successfully", description: "Stock has been updated." });
          form.reset({ medicine_id: "", quantity_sold: 1 });
          queryClient.invalidateQueries({ queryKey: getGetMedicinesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetSalesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        },
        onError: (err) => {
          toast({ variant: "destructive", title: "Failed to process sale", description: err.detail || "An error occurred" });
        }
      }
    );
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Point of Sale</h1>
        <p className="text-muted-foreground text-sm">Process new transactions and manage billing.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 shadow-sm border-border">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-primary" /> Transaction Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" data-testid="form-billing">
                <FormField
                  control={form.control}
                  name="medicine_id"
                  render={({ field }) => (
                    <FormItem>
                      <Label>Select Medicine</Label>
                      <Select onValueChange={field.onChange} value={field.value} disabled={isLoadingMedicines}>
                        <FormControl>
                          <SelectTrigger className="h-11" data-testid="select-medicine">
                            <SelectValue placeholder={isLoadingMedicines ? "Loading medicines..." : "Search and select medicine..."} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="max-h-60">
                          {medicines?.filter(m => m.quantity > 0).map(med => (
                            <SelectItem key={med.medicine_id} value={med.medicine_id.toString()}>
                              <div className="flex items-center justify-between w-full gap-4">
                                <span>{med.name}</span>
                                <span className="text-muted-foreground text-xs pr-4 border-r border-border">Stock: {med.quantity}</span>
                                <span className="font-mono text-sm">${med.price.toFixed(2)}</span>
                              </div>
                            </SelectItem>
                          ))}
                          {medicines?.filter(m => m.quantity === 0).map(med => (
                            <SelectItem key={med.medicine_id} value={med.medicine_id.toString()} disabled>
                              <div className="flex items-center justify-between w-full gap-4 opacity-50">
                                <span>{med.name} (Out of Stock)</span>
                                <span className="font-mono text-sm">${med.price.toFixed(2)}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="quantity_sold"
                    render={({ field }) => (
                      <FormItem>
                        <Label>Quantity</Label>
                        <FormControl>
                          <Input
                            type="number"
                            min="1"
                            step="1"
                            className="h-11 font-mono text-lg"
                            data-testid="input-billing-quantity"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="space-y-2">
                    <Label>Unit Price</Label>
                    <div className="h-11 flex items-center px-3 border border-border/50 bg-muted/30 rounded-md text-lg font-mono text-muted-foreground">
                      {selectedMed ? `$${selectedMed.price.toFixed(2)}` : "$0.00"}
                    </div>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-12 text-base font-medium shadow-sm"
                  disabled={createSale.isPending || !selectedMed}
                  data-testid="button-submit-sale"
                >
                  {createSale.isPending ? (
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  ) : (
                    <Receipt className="mr-2 h-5 w-5" />
                  )}
                  Process Payment
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-border bg-slate-50 dark:bg-slate-900/50">
          <CardHeader className="pb-4 border-b border-border/50">
            <CardTitle className="text-lg">Order Summary</CardTitle>
            <CardDescription>Live calculation</CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Item:</span>
              <span className="font-medium text-right max-w-[150px] truncate">{selectedMed?.name || "-"}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Qty x Price:</span>
              <span className="font-mono">{quantitySold || 0} × ${selectedMed?.price.toFixed(2) || "0.00"}</span>
            </div>
            
            <div className="pt-4 border-t border-border/50 flex justify-between items-center">
              <span className="font-semibold text-lg">Total</span>
              <span className="font-bold text-2xl text-primary font-mono" data-testid="text-billing-total">
                ${totalAmount.toFixed(2)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
