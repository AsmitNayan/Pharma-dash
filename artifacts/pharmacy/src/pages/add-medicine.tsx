import { useEffect } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Loader2, Save } from "lucide-react";
import { useCreateMedicine, useGetMedicine, useUpdateMedicine, getGetMedicinesQueryKey, getGetMedicineQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Link } from "wouter";

const medicineSchema = z.object({
  name: z.string().min(1, "Name is required"),
  price: z.coerce.number().min(0.01, "Price must be greater than 0"),
  quantity: z.coerce.number().min(0, "Quantity must be 0 or greater"),
  expiry_date: z.string().min(1, "Expiry date is required"),
});

type MedicineFormValues = z.infer<typeof medicineSchema>;

export default function AddMedicine() {
  const [location, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const idParam = searchParams.get("id");
  const isEditing = !!idParam;
  const medicineId = isEditing ? parseInt(idParam, 10) : undefined;

  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const createMutation = useCreateMedicine();
  const updateMutation = useUpdateMedicine();
  const { data: existingMedicine, isLoading: isLoadingExisting } = useGetMedicine(medicineId!, {
    query: { enabled: isEditing }
  });

  const form = useForm<MedicineFormValues>({
    resolver: zodResolver(medicineSchema),
    defaultValues: {
      name: "",
      price: 0,
      quantity: 0,
      expiry_date: new Date(new Date().setMonth(new Date().getMonth() + 12)).toISOString().split('T')[0], // default 1 yr from now
    },
  });

  useEffect(() => {
    if (isEditing && existingMedicine) {
      form.reset({
        name: existingMedicine.name,
        price: existingMedicine.price,
        quantity: existingMedicine.quantity,
        expiry_date: existingMedicine.expiry_date.split('T')[0],
      });
    }
  }, [isEditing, existingMedicine, form]);

  const onSubmit = (data: MedicineFormValues) => {
    if (isEditing && medicineId) {
      updateMutation.mutate(
        { id: medicineId, data },
        {
          onSuccess: () => {
            toast({ title: "Medicine updated successfully" });
            queryClient.invalidateQueries({ queryKey: getGetMedicinesQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetMedicineQueryKey(medicineId) });
            setLocation("/medicines");
          },
          onError: () => {
            toast({ variant: "destructive", title: "Failed to update medicine" });
          }
        }
      );
    } else {
      createMutation.mutate(
        { data },
        {
          onSuccess: () => {
            toast({ title: "Medicine added successfully" });
            queryClient.invalidateQueries({ queryKey: getGetMedicinesQueryKey() });
            setLocation("/medicines");
          },
          onError: () => {
            toast({ variant: "destructive", title: "Failed to add medicine" });
          }
        }
      );
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  if (isEditing && isLoadingExisting) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <Link href="/medicines">
          <Button variant="outline" size="icon" className="rounded-full shadow-sm">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {isEditing ? "Edit Medicine" : "Add New Medicine"}
          </h1>
          <p className="text-muted-foreground text-sm">
            {isEditing ? "Update existing inventory details." : "Enter details for a new inventory item."}
          </p>
        </div>
      </div>

      <Card className="shadow-sm border-border">
        <CardContent className="p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" data-testid="form-medicine">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <Label htmlFor="name">Medicine Name</Label>
                    <FormControl>
                      <Input
                        id="name"
                        placeholder="e.g. Amoxicillin 500mg"
                        data-testid="input-medicine-name"
                        className="h-11"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem className="space-y-2">
                      <Label htmlFor="price">Unit Price ($)</Label>
                      <FormControl>
                        <Input
                          id="price"
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          data-testid="input-medicine-price"
                          className="h-11 font-mono"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem className="space-y-2">
                      <Label htmlFor="quantity">Stock Quantity</Label>
                      <FormControl>
                        <Input
                          id="quantity"
                          type="number"
                          step="1"
                          placeholder="0"
                          data-testid="input-medicine-quantity"
                          className="h-11 font-mono"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="expiry_date"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <Label htmlFor="expiry_date">Expiry Date</Label>
                    <FormControl>
                      <Input
                        id="expiry_date"
                        type="date"
                        data-testid="input-medicine-expiry"
                        className="h-11"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="pt-4 border-t border-border flex justify-end">
                <Link href="/medicines">
                  <Button type="button" variant="ghost" className="mr-4">Cancel</Button>
                </Link>
                <Button
                  type="submit"
                  className="h-11 px-8 shadow-sm"
                  disabled={isPending}
                  data-testid="button-submit-medicine"
                >
                  {isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  {isEditing ? "Save Changes" : "Create Medicine"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
