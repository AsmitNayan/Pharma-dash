import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import ProtectedRoute from "@/components/protected-route";

// Pages
import Login from "./pages/login";
import Dashboard from "./pages/dashboard";
import Medicines from "./pages/medicines";
import AddMedicine from "./pages/add-medicine";
import Billing from "./pages/billing";
import Alerts from "./pages/alerts";
import Sales from "./pages/sales";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/" component={() => <ProtectedRoute component={Dashboard} />} />
      <Route path="/dashboard" component={() => <ProtectedRoute component={Dashboard} />} />
      <Route path="/medicines" component={() => <ProtectedRoute component={Medicines} />} />
      <Route path="/add-medicine" component={() => <ProtectedRoute component={AddMedicine} />} />
      <Route path="/billing" component={() => <ProtectedRoute component={Billing} />} />
      <Route path="/alerts" component={() => <ProtectedRoute component={Alerts} />} />
      <Route path="/sales" component={() => <ProtectedRoute component={Sales} />} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
